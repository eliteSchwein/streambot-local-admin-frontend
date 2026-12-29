<template>
  <v-card color="grey-darken-4" class="mb-4">
    <v-card-text>
      <div class="d-flex flex-wrap align-center ga-3">
        <v-icon icon="mdi-lan-connect" />
        <div class="flex-grow-1 pairing-text">
          <h2 class="text-subtitle-1 font-weight-bold">{{ $t('bot2bot.pairing.title') }}</h2>
          <p class="text-body-2 text-medium-emphasis">{{ $t('bot2bot.pairing.intro') }}</p>
        </div>
        <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" @click="start">{{ $t('bot2bot.pairing.open') }}</v-btn>
      </div>
      <v-alert v-if="paired" type="success" variant="tonal" density="compact" class="mt-3" closable :text="$t('bot2bot.pairing.done', { name: paired })" @click:close="paired = ''" />
    </v-card-text>

    <v-dialog v-model="open" max-width="560">
      <v-card :title="$t('bot2bot.pairing.title')">
        <v-card-text>
          <section>
            <h3 class="text-subtitle-2">{{ $t('bot2bot.pairing.showTitle') }}</h3>
            <p class="text-body-2 text-medium-emphasis mb-2">{{ $t('bot2bot.pairing.showHint') }}</p>
            <v-btn v-if="!code" variant="tonal" prepend-icon="mdi-key-plus" :loading="busy === 'code'" :disabled="Boolean(busy)" @click="createCode">
              {{ $t('bot2bot.pairing.create') }}
            </v-btn>
            <v-textarea
              v-else
              :model-value="code"
              :label="$t('bot2bot.pairing.code')"
              :hint="$t('bot2bot.pairing.valid')"
              persistent-hint
              readonly
              rows="3"
              no-resize
              variant="outlined"
              density="comfortable"
            >
              <template #append-inner>
                <v-btn :icon="copied ? 'mdi-check' : 'mdi-content-copy'" variant="text" size="small" :aria-label="$t('common.copy')" @click="copy" />
              </template>
            </v-textarea>
          </section>

          <div class="d-flex align-center ga-3 my-5">
            <v-divider />
            <span class="text-body-2 text-medium-emphasis">{{ $t('bot2bot.pairing.or') }}</span>
            <v-divider />
          </div>

          <form @submit.prevent="join">
            <h3 class="text-subtitle-2">{{ $t('bot2bot.pairing.enterTitle') }}</h3>
            <p class="text-body-2 text-medium-emphasis mb-2">{{ $t('bot2bot.pairing.enterHint') }}</p>
            <v-text-field
              v-model="entered"
              :label="$t('bot2bot.pairing.code')"
              autocomplete="off"
              variant="outlined"
              density="comfortable"
              hide-details
              class="mb-3"
            />
            <v-btn type="submit" color="primary" variant="flat" prepend-icon="mdi-lan-connect" :loading="busy === 'join'" :disabled="!entered.trim() || Boolean(busy)">
              {{ $t('bot2bot.pairing.join') }}
            </v-btn>
          </form>

          <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mt-4" :text="error" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="open = false">{{ $t('common.close') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useAppStore } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import { copyText } from '@/helper/ClipboardHelper'
import { bot2botErrorText } from '@/helper/Bot2BotHelper'

const store = useAppStore()
const open = ref(false)
const code = ref('')
const entered = ref('')
const copied = ref(false)
const busy = ref<'' | 'code' | 'join'>('')
const error = ref('')
/** Name of the bot that was paired last. */
const paired = ref('')
let expiry: ReturnType<typeof setTimeout> | undefined

const lanPeers = computed(() => (store.getBot2Bot?.peers ?? []).filter(peer => peer.lan))

function forgetCode() {
  clearTimeout(expiry)
  code.value = ''
  copied.value = false
}

function start() {
  forgetCode()
  entered.value = ''
  error.value = ''
  paired.value = ''
  open.value = true
}

async function run(action: 'code' | 'join', request: () => Promise<void>) {
  busy.value = action
  error.value = ''
  try {
    await request()
  } catch (failure) {
    error.value = bot2botErrorText(failure)
  } finally {
    busy.value = ''
  }
}

function createCode() {
  return run('code', async () => {
    const answer = await backendRequest<{ code: string, expires_in: number }>('bot2bot_lan_code')
    forgetCode()
    code.value = answer.code
    expiry = setTimeout(forgetCode, answer.expires_in * 1000)
  })
}

function join() {
  return run('join', async () => {
    const { name } = await backendRequest<{ name: string }>('bot2bot_lan_join', { code: entered.value.trim() })
    finish(name)
  })
}

async function copy() {
  copied.value = await copyText(code.value)
}

function finish(name: string) {
  forgetCode()
  open.value = false
  paired.value = name
}

watch(lanPeers, (now, before) => {
  if (now.length < before.length) paired.value = ''
  // The other bot entered the code that is shown here.
  if (!code.value) return
  const added = now.find(peer => !before.some(old => old.id === peer.id))
  if (added) finish(added.name || added.id)
})

onBeforeUnmount(() => clearTimeout(expiry))
</script>

<style scoped>
.pairing-text {
  flex-basis: 240px;
}
</style>
