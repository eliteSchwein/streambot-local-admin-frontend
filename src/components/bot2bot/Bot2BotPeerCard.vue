<template>
  <v-card color="grey-darken-4" class="mb-4">
    <v-card-title class="d-flex align-center flex-wrap ga-2">
      <v-icon icon="mdi-robot-outline" />
      <span role="heading" aria-level="2" class="text-subtitle-1 font-weight-bold text-truncate">{{ name }}</span>
      <v-chip size="small" variant="tonal" :color="status.color">{{ $t(`bot2bot.status.${status.key}`) }}</v-chip>
      <v-chip v-if="peer.lan" size="small" variant="tonal" prepend-icon="mdi-lan" :color="peer.lan.online ? 'success' : 'grey'">{{ $t('bot2bot.way.lan') }}</v-chip>
      <v-chip v-if="peer.cloud" size="small" variant="tonal" prepend-icon="mdi-cloud-outline">{{ $t('bot2bot.way.cloud') }}</v-chip>
    </v-card-title>

    <v-card-text>
      <v-alert v-if="peer.lan?.problem" type="warning" variant="tonal" density="compact" class="mb-4">
        {{ $t('bot2bot.way.problem', { problem: peer.lan.problem }) }}
      </v-alert>
      <template v-if="peer.known">
        <Bot2BotQuickSend :id="peer.id" :name="name" :online="peer.online" :macro-names="ownMacros" :events="eventItems([])" />
        <v-divider class="my-5" />
      </template>

      <section :aria-label="$t('bot2bot.rules.title', { name })">
        <h3 class="text-subtitle-2">{{ $t('bot2bot.rules.title', { name }) }}</h3>
        <p class="text-body-2 text-medium-emphasis mb-3">{{ $t('bot2bot.rules.hint', { name }) }}</p>

        <div class="d-flex flex-wrap ga-2 mb-2">
          <v-btn size="small" variant="tonal" prepend-icon="mdi-check-all" :disabled="busy === 'save'" @click="allowEverything">
            {{ $t('bot2bot.rules.allowAll') }}
          </v-btn>
          <v-btn size="small" variant="tonal" prepend-icon="mdi-cancel" :disabled="busy === 'save'" @click="blockEverything">
            {{ $t('bot2bot.rules.blockAll') }}
          </v-btn>
        </div>

        <v-switch
          :model-value="values.allow_alerts"
          :label="$t('bot2bot.allowAlerts')"
          :disabled="busy === 'save'"
          color="primary"
          inset
          hide-details
          @update:model-value="edit('allow_alerts', Boolean($event))"
        />
      </section>

      <template v-for="field in fields" :key="field.key">
        <template v-if="field.key === 'forward_events'">
          <v-divider class="my-5" />
          <h3 class="text-subtitle-2">{{ $t('bot2bot.forward.title', { name }) }}</h3>
          <p class="text-body-2 text-medium-emphasis">{{ $t('bot2bot.forward.hint', { name }) }}</p>
        </template>
        <v-autocomplete
          :model-value="values[field.key]"
          :items="field.items"
          :label="$t(field.label)"
          :placeholder="$t('bot2bot.nothingSelected')"
          persistent-placeholder
          :hint="$t(field.hint, { name })"
          :disabled="busy === 'save'"
          persistent-hint
          multiple
          chips
          closable-chips
          clearable
          variant="outlined"
          density="comfortable"
          class="mt-3"
          @update:model-value="edit(field.key, $event ?? [])"
        />
        <div v-if="field.key !== 'allowed_macros'" class="d-flex flex-wrap align-center ga-2 mt-2">
          <span class="text-body-2 text-medium-emphasis">{{ $t('bot2bot.groups.label') }}</span>
          <v-chip
            v-for="group in groups"
            :key="group.key"
            :prepend-icon="hasGroup(field.key, group.events) ? 'mdi-check' : group.icon"
            :color="hasGroup(field.key, group.events) ? 'primary' : undefined"
            :aria-pressed="hasGroup(field.key, group.events)"
            :disabled="busy === 'save'"
            size="small"
            @click="toggleGroup(field.key, group.events)"
          >
            {{ $t(`bot2bot.groups.${group.key}`) }}
          </v-chip>
        </div>
      </template>

      <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mt-3" :text="error" />
    </v-card-text>

    <v-card-actions class="flex-wrap px-4 pb-4">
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
      <v-btn v-if="peer.lan" prepend-icon="mdi-lan-disconnect" variant="text" :disabled="Boolean(busy)" @click="confirmUnpair = true">
        {{ $t('bot2bot.unpair.action') }}
      </v-btn>
      <v-spacer />
      <span v-if="changed" class="text-body-2 text-warning mr-2">{{ $t('bot2bot.unsaved') }}</span>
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

    <v-dialog v-model="confirmUnpair" max-width="420">
      <v-card :title="$t('bot2bot.unpair.title', { name })" :text="$t(peer.cloud ? 'bot2bot.unpair.textCloud' : 'bot2bot.unpair.text')">
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="confirmUnpair = false">{{ $t('common.cancel') }}</v-btn>
          <v-btn color="error" variant="flat" @click="unpair">{{ $t('bot2bot.unpair.action') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="confirmRemove" max-width="420">
      <v-card :title="$t('bot2bot.removeTitle')" :text="$t('bot2bot.removeText', { name: name })">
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
import Bot2BotQuickSend from './Bot2BotQuickSend.vue'
import { useAppStore, type Bot2BotPeer } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import { filterVisibleMacroNames } from '@/helper/MacroHelper'
import { BOT2BOT_EVENT_GROUPS, bot2botErrorText, bot2botEventLabel, type Bot2BotDraft } from '@/helper/Bot2BotHelper'

type Rules = Pick<Bot2BotPeer, 'allow_alerts' | 'allowed_macros' | 'allowed_events' | 'forward_events'>
type ListKey = Exclude<keyof Rules, 'allow_alerts'>

const LIST_KEYS: ListKey[] = ['allowed_macros', 'allowed_events', 'forward_events']

const props = defineProps<{ peer: Bot2BotPeer, events: string[] }>()

const store = useAppStore()
const { t, te } = useI18n()

/** Unsaved input; the page keeps it, as a bot without rules is gone while the cloud is disconnected. */
const draft = defineModel<Bot2BotDraft>('draft')
const busy = ref<'' | 'save' | 'remove'>('')
const error = ref('')
const confirmRemove = ref(false)
const confirmUnpair = ref(false)
const name = computed(() => props.peer.name || props.peer.id)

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

const ownMacros = computed(() => filterVisibleMacroNames(Object.keys(store.getMacros ?? {})).sort((a, b) => a.localeCompare(b)))

const macroItems = computed(() => Array.from(new Set([
  ...ownMacros.value,
  ...values.value.allowed_macros,
])).sort((a, b) => a.localeCompare(b)))

function eventItems(selected: string[]) {
  return Array.from(new Set([...props.events, ...selected]), value => ({ value, title: bot2botEventLabel(value, t, te) }))
    .sort((a, b) => a.title.localeCompare(b.title))
}

const fields = computed<{ key: ListKey, label: string, hint: string, items: string[] | { value: string, title: string }[] }[]>(() => [
  { key: 'allowed_macros', label: 'bot2bot.allowedMacros', hint: 'bot2bot.allowedMacrosHint', items: macroItems.value },
  { key: 'allowed_events', label: 'bot2bot.allowedEvents', hint: 'bot2bot.allowedEventsHint', items: eventItems(values.value.allowed_events) },
  { key: 'forward_events', label: 'bot2bot.forwardEvents', hint: 'bot2bot.forwardEventsHint', items: eventItems(values.value.forward_events) },
])

const groups = computed(() => BOT2BOT_EVENT_GROUPS
  .map(group => ({ ...group, events: props.events.filter(group.includes) }))
  .filter(group => group.events.length))

function hasGroup(key: ListKey, events: string[]) {
  return events.every(event => values.value[key].includes(event))
}

function toggleGroup(key: ListKey, events: string[]) {
  const others = values.value[key].filter(event => !events.includes(event))
  edit(key, hasGroup(key, events) ? others : [...others, ...events])
}

function allowEverything() {
  setDraft({ ...values.value, allow_alerts: true, allowed_macros: macroItems.value, allowed_events: [...new Set([...values.value.allowed_events, ...props.events])] })
}

function blockEverything() {
  setDraft({ ...values.value, allow_alerts: false, allowed_macros: [], allowed_events: [] })
}

async function run(action: 'save' | 'remove', request: () => Promise<void>) {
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

function save() {
  return run('save', async () => {
    // The bot notifies every panel of the new rules; this answer could be older than the last notify.
    await backendRequest('bot2bot_peer_save', { id: props.peer.id, ...values.value })
  })
}

function unpair() {
  confirmUnpair.value = false
  return run('remove', async () => {
    await backendRequest('bot2bot_lan_unpair', { id: props.peer.id })
  })
}

function remove() {
  confirmRemove.value = false
  return run('remove', async () => {
    await backendRequest('bot2bot_peer_remove', { id: props.peer.id })
  })
}
</script>
