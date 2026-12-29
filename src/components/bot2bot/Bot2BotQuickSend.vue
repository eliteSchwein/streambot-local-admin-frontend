<template>
  <section :aria-label="$t('bot2bot.quick.title', { name })">
    <h3 class="text-subtitle-2 mb-2">{{ $t('bot2bot.quick.title', { name }) }}</h3>

    <p v-if="!online" class="text-body-2 text-medium-emphasis">{{ $t('bot2bot.quick.offline', { name }) }}</p>

    <template v-else>
      <v-btn-toggle v-model="kind" mandatory density="comfortable" variant="outlined" color="primary" class="mb-3" :aria-label="$t('bot2bot.quick.what')">
        <v-btn v-for="(icon, option) in KINDS" :key="option" :value="option" :prepend-icon="icon">
          {{ $t(`bot2bot.quick.${option}`) }}
        </v-btn>
      </v-btn-toggle>

      <form class="d-flex flex-wrap align-start ga-2" @submit.prevent="send({ kind, value: input[kind] })">
        <v-text-field
          v-if="kind === 'alert'"
          v-model="input.alert"
          :label="$t('bot2bot.quick.message')"
          class="quick-input"
          variant="outlined"
          density="comfortable"
          hide-details
        />
        <v-combobox
          v-else-if="kind === 'macro'"
          :model-value="input.macro"
          :items="macroNames"
          :label="$t('macro.bot2bot.macroName')"
          :hint="$t('bot2bot.quick.macroHint')"
          persistent-hint
          class="quick-input"
          variant="outlined"
          density="comfortable"
          @update:model-value="input.macro = String($event ?? '')"
        />
        <v-autocomplete
          v-else
          :model-value="input.event || null"
          :items="events"
          :label="$t('macro.bot2bot.eventName')"
          :hint="$t('bot2bot.quick.eventHint')"
          persistent-hint
          class="quick-input"
          variant="outlined"
          density="comfortable"
          @update:model-value="input.event = String($event ?? '')"
        />
        <v-btn type="submit" color="primary" variant="flat" height="48" prepend-icon="mdi-send" :loading="busy" :disabled="!input[kind].trim()">
          {{ $t('bot2bot.quick.send') }}
        </v-btn>
      </form>

      <div v-if="recent.length" class="d-flex flex-wrap align-center ga-2 mt-3">
        <span class="text-body-2 text-medium-emphasis">{{ $t('bot2bot.quick.again') }}</span>
        <v-chip
          v-for="action in recent"
          :key="`${action.kind}:${action.value}`"
          :prepend-icon="KINDS[action.kind]"
          :disabled="busy"
          size="small"
          @click="send(action)"
        >
          <span class="text-truncate recent-label">{{ label(action) }}</span>
        </v-chip>
      </div>

      <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mt-3" :text="error" />
      <v-alert v-else-if="sent && accepted" type="success" variant="tonal" density="compact" class="mt-3" closable :text="$t('bot2bot.quick.accepted', { what: label(sent), name })" @click:close="sent = null" />
      <v-alert v-else-if="sent" type="info" variant="tonal" density="compact" class="mt-3" closable @click:close="sent = null">
        {{ $t('bot2bot.quick.sent', { what: label(sent) }) }}
        {{ $t(`bot2bot.quick.nothing.${sent.kind}`, { name }) }}
      </v-alert>
    </template>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { backendRequest } from '@/plugins/backendRequest'
import {
  addRecentAction, bot2botErrorText, loadRecentActions, type Bot2BotAction, type Bot2BotKind,
} from '@/helper/Bot2BotHelper'

const KINDS: Record<Bot2BotKind, string> = {
  alert: 'mdi-message-text-outline',
  macro: 'mdi-play-network-outline',
  event: 'mdi-lightning-bolt',
}

/** `accepted` is null when it went through the cloud after all. */
interface Answer { accepted: boolean | null, error: string | null }

const { t } = useI18n()
const props = defineProps<{
  id: string
  name: string
  online: boolean
  macroNames: string[]
  events: { value: string, title: string }[]
}>()

const kind = ref<Bot2BotKind>('alert')
const input = reactive<Record<Bot2BotKind, string>>({ alert: '', macro: '', event: '' })
const recent = ref<Bot2BotAction[]>(loadRecentActions(props.id))
const busy = ref(false)
const error = ref('')
const sent = ref<Bot2BotAction | null>(null)
/** The other bot confirmed it. */
const accepted = ref(false)

function label(action: Bot2BotAction): string {
  return action.kind === 'event' ? props.events.find(event => event.value === action.value)?.title ?? action.value : action.value
}

async function send(action: Bot2BotAction) {
  const value = action.value?.trim()
  if (!value || busy.value) return
  busy.value = true
  error.value = ''
  sent.value = null
  const field = action.kind === 'alert' ? 'message' : action.kind
  try {
    const reply = await backendRequest<{ answers?: Answer[] }>('bot2bot_send', { kind: action.kind, to: props.id, [field]: value })
    // Only a bot of the local network answers; the cloud just passes the message on.
    const answer = reply.answers?.[0]
    if (answer?.accepted === false) throw new Error(t('bot2bot.quick.refused', { name: props.name, reason: answer.error ?? '' }))
    accepted.value = answer?.accepted === true
    sent.value = { kind: action.kind, value }
    recent.value = addRecentAction(props.id, sent.value)
  } catch (failure) {
    error.value = bot2botErrorText(failure)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.quick-input {
  flex: 1 1 240px;
}

.recent-label {
  max-width: 220px;
}
</style>
