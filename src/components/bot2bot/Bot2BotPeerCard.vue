<template>
  <v-card color="grey-darken-4" class="mb-4">
    <v-card-title class="d-flex align-center flex-wrap ga-2">
      <v-icon icon="mdi-robot-outline" />
      <span role="heading" aria-level="2" class="text-subtitle-1 font-weight-bold text-truncate">{{ peer.name || peer.id }}</span>
      <v-chip size="small" variant="tonal" :color="status.color">{{ $t(`bot2bot.status.${status.key}`) }}</v-chip>
    </v-card-title>

    <v-card-text>
      <v-switch
        :model-value="values.allow_alerts"
        :label="$t('bot2bot.allowAlerts')"
        :disabled="busy === 'save'"
        color="primary"
        inset
        hide-details
        @update:model-value="edit('allow_alerts', Boolean($event))"
      />

      <v-autocomplete
        v-for="field in fields"
        :key="field.key"
        :model-value="values[field.key]"
        :items="field.items"
        :label="$t(field.label)"
        :hint="$t(field.hint)"
        :disabled="busy === 'save'"
        persistent-hint
        multiple
        chips
        closable-chips
        variant="outlined"
        density="comfortable"
        class="mt-3"
        @update:model-value="edit(field.key, $event)"
      />

      <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mt-3" :text="error" />
      <v-alert
        v-if="sent"
        type="success"
        variant="tonal"
        density="compact"
        class="mt-3"
        closable
        :text="$t('bot2bot.testSent')"
        @click:close="sent = false"
      />
    </v-card-text>

    <v-card-actions class="flex-wrap px-4 pb-4">
      <v-btn
        v-if="peer.known && peer.online"
        prepend-icon="mdi-bell-ring-outline"
        variant="tonal"
        :loading="busy === 'test'"
        :disabled="Boolean(busy)"
        @click="sendTest"
      >
        {{ $t('bot2bot.sendTest') }}
      </v-btn>
      <v-btn
        v-if="!peer.known"
        prepend-icon="mdi-delete-outline"
        color="error"
        variant="text"
        :loading="busy === 'remove'"
        :disabled="Boolean(busy)"
        @click="confirmRemove = true"
      >
        {{ $t('common.remove') }}
      </v-btn>
      <v-spacer />
      <v-btn
        prepend-icon="mdi-content-save"
        color="primary"
        variant="flat"
        :loading="busy === 'save'"
        :disabled="!changed || Boolean(busy)"
        @click="save"
      >
        {{ $t('common.save') }}
      </v-btn>
    </v-card-actions>

    <v-dialog v-model="confirmRemove" max-width="420">
      <v-card :title="$t('bot2bot.removeTitle')" :text="$t('bot2bot.removeText', { name: peer.name || peer.id })">
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="confirmRemove = false">{{ $t('common.cancel') }}</v-btn>
          <v-btn color="error" variant="flat" @click="remove">{{ $t('common.remove') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore, type Bot2BotPeer } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import { filterVisibleMacroNames } from '@/helper/MacroHelper'
import { bot2botErrorText, bot2botEventLabel, type Bot2BotDraft } from '@/helper/Bot2BotHelper'

type Rules = Pick<Bot2BotPeer, 'allow_alerts' | 'allowed_macros' | 'allowed_events' | 'forward_events'>
type ListKey = Exclude<keyof Rules, 'allow_alerts'>

const LIST_KEYS: ListKey[] = ['allowed_macros', 'allowed_events', 'forward_events']

const props = defineProps<{ peer: Bot2BotPeer, events: string[] }>()

const store = useAppStore()
const { t, te } = useI18n()

/** Unsaved input; the page keeps it, as a bot without rules is gone while the cloud is disconnected. */
const draft = defineModel<Bot2BotDraft>('draft')
const busy = ref<'' | 'save' | 'remove' | 'test'>('')
const error = ref('')
const sent = ref(false)
const confirmRemove = ref(false)

/** Edits are applied to the live list, so they never bring back what another panel removed. */
function edited(key: ListKey): string[] {
  const change = draft.value?.[key]
  const live = props.peer[key]
  if (!change) return live
  return [...live.filter(name => !change.removed.includes(name)), ...change.added.filter(name => !live.includes(name))]
}

const values = computed<Rules>(() => ({
  allow_alerts: draft.value?.allow_alerts ?? props.peer.allow_alerts,
  allowed_macros: edited('allowed_macros'),
  allowed_events: edited('allowed_events'),
  forward_events: edited('forward_events'),
}))

/** Keeps of the wanted rules what differs from the live ones. */
function setDraft(wanted: Rules) {
  const next: Bot2BotDraft = {}
  if (wanted.allow_alerts !== props.peer.allow_alerts) next.allow_alerts = wanted.allow_alerts
  for (const key of LIST_KEYS) {
    const live = props.peer[key]
    const added = wanted[key].filter(name => !live.includes(name))
    const removed = live.filter(name => !wanted[key].includes(name))
    if (added.length || removed.length) next[key] = { added, removed }
  }
  draft.value = Object.keys(next).length ? next : undefined
}

function edit<K extends keyof Rules>(key: K, value: Rules[K]) {
  setDraft({ ...values.value, [key]: value })
}

// Drops what became live, for example after saving.
watch(() => props.peer, () => { if (draft.value) setDraft(values.value) }, { immediate: true })

const changed = computed(() => draft.value !== undefined)

const status = computed(() => {
  if (!props.peer.known) return { key: 'unknown', color: 'warning' }
  return props.peer.online ? { key: 'online', color: 'success' } : { key: 'offline', color: 'grey' }
})

const macroItems = computed(() => Array.from(new Set([
  ...filterVisibleMacroNames(Object.keys(store.getMacros ?? {})),
  ...values.value.allowed_macros,
])).sort((a, b) => a.localeCompare(b)))

function eventItems(selected: string[]) {
  return Array.from(new Set([...props.events, ...selected]), value => ({ value, title: bot2botEventLabel(value, t, te) }))
    .sort((a, b) => a.title.localeCompare(b.title))
}

const fields = computed<{ key: ListKey, label: string, hint: string, items: string[] | { value: string, title: string }[] }[]>(() => [
  { key: 'allowed_macros', label: 'bot2bot.allowedMacros', hint: 'bot2bot.allowedMacrosHint', items: macroItems.value },
  { key: 'allowed_events', label: 'bot2bot.allowedEvents', hint: 'bot2bot.notes.eventRuns', items: eventItems(values.value.allowed_events) },
  { key: 'forward_events', label: 'bot2bot.forwardEvents', hint: 'bot2bot.notes.forwardNeedsAllow', items: eventItems(values.value.forward_events) },
])

async function run(action: 'save' | 'remove' | 'test', request: () => Promise<void>) {
  busy.value = action
  error.value = ''
  sent.value = false
  try {
    await request()
  } catch (failure) {
    error.value = bot2botErrorText(failure)
  } finally {
    busy.value = ''
  }
}

function save() {
  return run('save', async () => {
    // The bot notifies every panel of the new rules; this answer could be older than the last notify.
    await backendRequest('bot2bot_peer_save', { id: props.peer.id, ...values.value })
  })
}

function remove() {
  confirmRemove.value = false
  return run('remove', async () => {
    await backendRequest('bot2bot_peer_remove', { id: props.peer.id })
  })
}

function sendTest() {
  return run('test', async () => {
    await backendRequest('bot2bot_send', { kind: 'alert', to: props.peer.id, message: t('bot2bot.testMessage') })
    sent.value = true
  })
}
</script>
