<template>
  <v-card class="overflow-auto mx-auto" max-height="100%" elevation="0" color="transparent" max-width="100%">
    <v-card-title class="d-flex align-center ga-2 px-3 pt-3">
      <v-icon icon="mdi-history" />
      <span>{{ $t('interactionLog.title') }}</span>
    </v-card-title>

    <v-card-text>
      <DatabaseStatusAlert />

      <template v-if="store.hasPostgresConnected">
        <p class="text-body-2 text-medium-emphasis mb-3">{{ $t('interactionLog.description') }}</p>

        <div class="d-flex flex-wrap align-center ga-4 mb-3">
          <v-text-field v-model="search" class="log-search" :label="$t('interactionLog.search')" prepend-inner-icon="mdi-magnify" clearable variant="outlined" density="comfortable" hide-details />
          <v-select v-model="filter" class="log-filter" :items="filters" :label="$t('interactionLog.show')" variant="outlined" density="comfortable" hide-details />
        </div>

        <v-alert v-if="error" type="error" variant="tonal" class="mb-3" :text="error" />
        <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-2" />
        <p v-else-if="!entries.length && !error" class="text-center text-medium-emphasis py-8">{{ $t('interactionLog.empty') }}</p>

        <v-card v-for="entry in entries" :key="entry.key" class="log-entry mb-2 pa-3" color="grey-darken-3" variant="flat">
          <div class="d-flex flex-wrap align-center ga-2">
            <v-icon :icon="SOURCE_ICONS[entry.source] ?? 'mdi-play-circle-outline'" :title="$t(`interactionLog.sources.${entry.source}`)" size="20" />
            <strong>{{ title(entry) }}</strong>
            <span v-if="entry.user_name" class="text-medium-emphasis">{{ entry.user_name }}</span>
            <v-chip v-if="entry.state !== 'finished'" size="x-small" :color="entry.state === 'failed' ? 'error' : 'grey'">{{ $t(`interactions.states.${entry.state}`) }}</v-chip>
            <v-spacer />
            <time class="text-caption text-medium-emphasis" :datetime="entry.created_at">{{ formatDate(entry.created_at) }}</time>
          </div>
          <div v-if="entry.error" class="text-caption text-error mt-1">{{ entry.error }}</div>

          <div v-for="change in entry.transactions" :key="change.id" class="log-change d-flex flex-wrap align-center ga-2 mt-2" :class="{ 'log-change--reverted': change.reverted_by !== null }">
            <v-icon :icon="change.reverts === null ? 'mdi-cash' : 'mdi-undo'" size="18" class="text-medium-emphasis" />
            <strong class="log-change__amount" :class="change.delta < 0 ? 'text-error' : 'text-success'">{{ signed(change.delta) }} {{ change.currency_name }}</strong>
            <span>{{ change.display_name || change.login || change.user_id }}</span>
            <span class="text-caption text-medium-emphasis">{{ interactionText(change.reason) }} · {{ $t('interactionLog.balanceAfter', { balance: change.balance_after.toLocaleString(locale) }) }}</span>
            <v-spacer />
            <v-chip v-if="change.reverted_by !== null" size="x-small">{{ $t('interactionLog.reverted') }}</v-chip>
            <v-btn v-else-if="canRevert(change)" size="small" variant="tonal" prepend-icon="mdi-undo" @click="askRevert(change, entry)">{{ $t('interactionLog.revert') }}</v-btn>
          </div>

          <div v-for="(change, index) in entry.variables" :key="`variable-${index}`" class="log-change d-flex flex-wrap align-center ga-2 mt-2" :class="{ 'log-change--reverted': change.reverted }">
            <v-icon :icon="change.is_revert ? 'mdi-undo' : 'mdi-variable'" size="18" class="text-medium-emphasis" />
            <strong>{{ change.key }}</strong>
            <span class="log-value text-medium-emphasis" :title="variableText(change.old_value, $t('interactionLog.unset'))">{{ variableText(change.old_value, $t('interactionLog.unset')) }}</span>
            <v-icon icon="mdi-arrow-right" size="16" />
            <span class="log-value" :title="variableText(change.new_value, $t('interactionLog.deleted'))">{{ variableText(change.new_value, $t('interactionLog.deleted')) }}</span>
            <v-spacer />
            <v-chip v-if="change.reverted" size="x-small">{{ $t('interactionLog.reverted') }}</v-chip>
            <v-btn v-else-if="change.can_revert" size="small" variant="tonal" prepend-icon="mdi-undo" @click="revertingVariable = { entry: entry.key, index, change }">{{ $t('interactionLog.revert') }}</v-btn>
          </div>
        </v-card>

        <div v-if="page > 1 || more" class="d-flex justify-center align-center ga-3 mt-3">
          <v-btn icon="mdi-chevron-left" size="small" variant="text" :aria-label="$t('interactionLog.newer')" :disabled="page === 1" @click="page--" />
          <span>{{ page }}</span>
          <v-btn icon="mdi-chevron-right" size="small" variant="text" :aria-label="$t('interactionLog.older')" :disabled="!more" @click="page++" />
        </div>
      </template>
    </v-card-text>

    <RevertMoneyDialog v-if="revertOpen" v-model="revertOpen" :changes="reverting" @reverted="load(true)" />
    <RevertVariableDialog v-if="revertingVariable" v-bind="revertingVariable" @close="revertingVariable = null" @reverted="load(true)" />
  </v-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import DatabaseStatusAlert from '@/components/DatabaseStatusAlert.vue'
import RevertMoneyDialog from '@/components/dialogs/RevertMoneyDialog.vue'
import RevertVariableDialog from '@/components/dialogs/RevertVariableDialog.vue'
import { canRevert, loadInteractionLog, revertedTogether, variableText, type LogEntry, type LogSource, type MoneyChange, type VariableChange } from '@/helper/InteractionLog'
import { interactionText } from '@/helper/InteractionText'

const PAGE_SIZE = 25
const SOURCE_ICONS: Record<LogSource, string> = {
  command: 'mdi-console-line', event: 'mdi-lightning-bolt', channel_point: 'mdi-star-circle', api: 'mdi-api', money: 'mdi-cash-multiple', variable: 'mdi-variable',
}

const store = useAppStore()
const { locale, t } = useI18n()
const search = ref<string | null>('')
const filter = ref<'all' | 'money' | 'variables'>('all')
const filters = computed(() => (['all', 'money', 'variables'] as const).map(value => ({ value, title: t(`interactionLog.filters.${value}`) })))
const page = ref(1)
const entries = ref<LogEntry[]>([])
const more = ref(false)
const loading = ref(false)
const error = ref('')
const revertOpen = ref(false)
const reverting = ref<MoneyChange[]>([])
const revertingVariable = ref<{ entry: string, index: number, change: VariableChange } | null>(null)

let request = 0
let searchTimer: ReturnType<typeof setTimeout> | undefined
let liveTimer: ReturnType<typeof setTimeout> | undefined

async function load(silent = false) {
  if (!store.hasPostgresConnected) return
  // Only the newest request may fill the page.
  const current = ++request
  loading.value = !silent
  try {
    const result = await loadInteractionLog({ search: search.value ?? '', only_money: filter.value === 'money', only_variables: filter.value === 'variables', limit: PAGE_SIZE, offset: (page.value - 1) * PAGE_SIZE })
    if (current !== request) return
    entries.value = result.entries
    more.value = result.more
    error.value = ''
  } catch (failure) {
    if (current === request) error.value = failure instanceof Error ? failure.message : String(failure)
  } finally {
    if (current === request) loading.value = false
  }
}

/** Back to the first page; changing the page loads it. */
function restart() {
  if (page.value === 1) void load()
  else page.value = 1
}

function askRevert(change: MoneyChange, entry: LogEntry) {
  reverting.value = revertedTogether(change, entry.transactions)
  revertOpen.value = true
}

function title(entry: LogEntry): string {
  const text = entry.name || entry.transactions[0]?.reason
  return text ? interactionText(text) : t(`interactionLog.sources.${entry.source}`)
}

const signed = (value: number) => value.toLocaleString(locale.value, { signDisplay: 'exceptZero' })
const formatDate = (value: string) => new Date(value).toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'medium' })

watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(restart, 300)
})
watch(filter, restart)
watch(page, () => load())
watch(() => store.hasPostgresConnected, () => load())
// Chatting changes users all the time, so live updates are collected.
watch([() => store.interactionLogRevision, () => store.usersChanged], () => {
  liveTimer ??= setTimeout(() => {
    liveTimer = undefined
    void load(true)
  }, 2_000)
})

onMounted(() => load())
onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  clearTimeout(liveTimer)
})
</script>

<style scoped>
.log-search {
  flex: 1 1 260px;
}

.log-filter {
  flex: 0 1 220px;
}

.log-value {
  max-width: 100%;
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}

.log-change {
  padding-left: 28px;
}

.log-change--reverted .log-change__amount {
  text-decoration: line-through;
  opacity: .6;
}
</style>
