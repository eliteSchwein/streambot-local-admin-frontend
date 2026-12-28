<template>
  <v-select
    :model-value="selected"
    :items="options"
    :label="$t('macro.bot2bot.target')"
    :error-messages="invalid ? $t('macro.bot2bot.noTarget') : ''"
    prepend-inner-icon="mdi-robot-outline"
    variant="outlined"
    density="comfortable"
    hide-details="auto"
    multiple
    chips
    closable-chips
    @update:model-value="select"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'

/** `to` of a bot2bot task: `all`, a bot or a list of bots (id or name). Missing means all. */
const props = defineProps<{ modelValue?: string | string[] | null }>()
const emit = defineEmits<{ 'update:modelValue': [value: string | string[]] }>()

const ALL = 'all'
const store = useAppStore()
const { t } = useI18n()

const values = computed(() => {
  const value = props.modelValue ?? ALL
  return (Array.isArray(value) ? value : [value]).map(String)
})

const selected = computed(() => {
  const bots = values.value.filter(bot => bot.trim())
  return bots.includes(ALL) ? [ALL] : bots
})

const invalid = computed(() => !values.value.length || values.value.some(bot => !bot.trim()))

const options = computed(() => {
  const peers = store.getBot2Bot?.peers ?? []
  const items = [
    { title: t('macro.bot2bot.allBots'), value: ALL },
    ...peers.map(peer => ({ title: peer.name || peer.id, value: peer.id })),
  ]
  // Hand-written names, variables and bots that are gone stay selected.
  for (const bot of selected.value) {
    if (!items.some(item => item.value === bot)) items.push({ title: bot, value: bot })
  }
  return items
})

function select(next: string[]) {
  if (next.includes(ALL) && !selected.value.includes(ALL)) {
    emit('update:modelValue', ALL)
    return
  }
  const bots = next.filter(bot => bot !== ALL)
  emit('update:modelValue', bots.length === 1 ? bots[0] : bots)
}
</script>
