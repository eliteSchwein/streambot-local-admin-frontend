<template>
  <v-dialog v-model="open" max-width="640" scrollable>
    <v-card color="grey-darken-4">
      <v-toolbar flat density="comfortable">
        <v-toolbar-title>
          <v-icon icon="mdi-robot-outline" start />
          {{ $t('audio.bots.title') }}
        </v-toolbar-title>
        <v-btn icon="mdi-close" variant="text" :aria-label="$t('common.close')" @click="open = false" />
      </v-toolbar>

      <v-card-text>
        <p class="text-body-2 text-medium-emphasis mb-4">{{ $t('audio.bots.intro') }}</p>
        <v-alert v-if="error" type="error" variant="tonal" density="comfortable" class="mb-4" :text="error" />
        <v-alert v-if="!peers.length" type="info" color="grey-darken-3" :text="$t('audio.bots.empty')" />

        <v-card v-for="peer in peers" :key="peer.id" variant="tonal" class="mb-3">
          <v-card-title class="d-flex align-center flex-wrap ga-2 text-body-1 font-weight-medium">
            <span class="flex-grow-1 text-truncate">{{ peer.name || peer.id }}</span>
            <v-chip v-if="peer.audio?.sending" size="small" color="success" prepend-icon="mdi-upload-network">{{ $t('audio.bots.sending') }}</v-chip>
            <v-chip v-if="peer.audio?.receiving.length" size="small" color="success" prepend-icon="mdi-download-network">{{ $t('audio.bots.receiving') }}</v-chip>
            <v-chip size="small" :color="peer.lan?.online ? 'success' : undefined">
              {{ $t(peer.lan?.online ? 'audio.bots.connected' : 'audio.bots.notConnected') }}
            </v-chip>
          </v-card-title>

          <v-card-text v-if="peer.lan">
            <v-alert v-if="peer.audio?.problem || peer.lan.problem" type="warning" variant="tonal" density="compact" class="mb-3">
              {{ peer.lan.problem || $t('audio.bots.problem', { problem: peer.audio?.problem }) }}
            </v-alert>
            <v-select
              :model-value="peer.send_microphones ?? []"
              :items="microphones"
              item-title="name"
              item-value="id"
              :label="$t('audio.bots.microphones')"
              :hint="$t('audio.bots.microphonesHint')"
              :no-data-text="$t('audio.bots.noMicrophones')"
              :disabled="busy === peer.id"
              prepend-inner-icon="mdi-microphone"
              variant="outlined"
              density="compact"
              persistent-hint
              multiple
              chips
              @update:model-value="save(peer, { send_microphones: $event })"
            />
            <v-switch
              :model-value="!peer.refuse_audio"
              :label="$t('audio.bots.accept')"
              :disabled="busy === peer.id"
              color="primary"
              density="compact"
              hide-details
              class="mt-3"
              @update:model-value="save(peer, { refuse_audio: !$event })"
            />
            <p v-if="receivedMicrophones(peer)" class="text-body-2 text-medium-emphasis mt-2">
              {{ $t('audio.bots.received', { names: receivedMicrophones(peer) }) }}
            </p>
          </v-card-text>

          <v-card-text v-else class="d-flex align-center flex-wrap ga-3">
            <span class="connect-text text-body-2 text-medium-emphasis" role="status">{{ searchText(peer) }}</span>
            <v-btn
              variant="tonal"
              size="small"
              prepend-icon="mdi-lan-connect"
              :disabled="!peer.online"
              :loading="peer.search?.searching || busy === peer.id"
              @click="connect(peer)"
            >
              {{ $t('audio.bots.connect') }}
            </v-btn>
          </v-card-text>
        </v-card>
      </v-card-text>

      <v-card-actions>
        <v-btn variant="text" to="/bot2bot">{{ $t('audio.bots.pairWithCode') }}</v-btn>
        <v-spacer />
        <v-btn variant="text" @click="open = false">{{ $t('common.close') }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore, type Bot2BotPeer, type Bot2BotState } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import { bot2botErrorText } from '@/helper/Bot2BotHelper'
import type { Microphone } from '@/helper/WebcamApi'

const open = defineModel<boolean>({ required: true })

const { t } = useI18n()
const store = useAppStore()
/** Id of the bot whose settings are being saved. */
const busy = ref('')
const error = ref('')

const peers = computed(() => (store.getBot2Bot?.peers ?? []).filter(peer => peer.known))
/** Those of other bots are not sent on. */
const microphones = computed(() => ((store.webcam?.microphones ?? []) as Microphone[]).filter(microphone => !microphone.source.startsWith('streambot_microphone_')))

const receivedMicrophones = (peer: Bot2BotPeer) => (peer.received_microphones ?? []).map(microphone => microphone.name).join(', ')

function searchText(peer: Bot2BotPeer): string {
  if (peer.search?.searching) return t('audio.bots.searching')
  if (peer.search?.problem) return t('audio.bots.notFound', { problem: peer.search.problem })
  return t(peer.online ? 'audio.bots.notLinked' : 'audio.bots.offline')
}

async function request(peer: Bot2BotPeer, method: string, params: Record<string, unknown> = {}) {
  busy.value = peer.id
  error.value = ''
  try {
    store.setBot2Bot(await backendRequest<Bot2BotState>(method, { id: peer.id, ...params }))
  } catch (failure) {
    error.value = bot2botErrorText(failure)
  } finally {
    busy.value = ''
  }
}

const save = (peer: Bot2BotPeer, changes: Pick<Partial<Bot2BotPeer>, 'refuse_audio' | 'send_microphones'>) => request(peer, 'bot2bot_audio_save', changes)
const connect = (peer: Bot2BotPeer) => request(peer, 'bot2bot_lan_search')

watch(open, isOpen => { if (isOpen) error.value = '' })
</script>

<style scoped>
.connect-text {
  flex: 1 1 260px;
}
</style>
