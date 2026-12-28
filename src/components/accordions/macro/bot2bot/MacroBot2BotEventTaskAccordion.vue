<template>
  <MacroTaskAccordionTemplate
    class="macro-bot2bot-event-task-accordion"
    :item="item"
    :index="index"
    icon="mdi-lightning-bolt"
    :title="$t('macro.presets.bot2bot.event')"
    :detail="data.event ? bot2botEventLabel(data.event, t, te) : ''"
    export-prefix="macro_bot2bot_event"
    @remove="$emit('remove')"
    @move-up="$emit('move-up')"
    @move-down="$emit('move-down')"
  >
    <Bot2BotTargetSelect v-model="data.to" class="mb-3" />

    <v-autocomplete
      :model-value="data.event || null"
      :items="eventItems"
      :label="$t('macro.bot2bot.eventName')"
      :error-messages="data.event ? '' : $t('macro.bot2bot.noEvent')"
      clearable
      prepend-inner-icon="mdi-lightning-bolt"
      density="comfortable"
      variant="outlined"
      class="mb-3"
      @update:model-value="data.event = String($event ?? '')"
    />

    <MacroApiKeyValueEditor
      v-model="data.variables"
      :label="$t('macro.bot2bot.variables')"
      :add-label="$t('macro.bot2bot.addVariable')"
      :key-label="$t('macro.bot2bot.variableName')"
      :value-label="$t('macro.bot2bot.variableValue')"
    />

    <v-alert type="info" variant="tonal" density="compact" class="mt-3">
      <div>{{ $t('bot2bot.notes.eventRuns') }}</div>
      <div>{{ $t('bot2bot.notes.variables') }}</div>
      <div>{{ $t('bot2bot.notes.twitchSkipped') }}</div>
    </v-alert>
  </MacroTaskAccordionTemplate>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import { bot2botEventLabel } from '@/helper/Bot2BotHelper'
import MacroTaskAccordionTemplate from '../MacroTaskAccordionTemplate.vue'
import MacroApiKeyValueEditor from '../api/MacroApiKeyValueEditor.vue'
import Bot2BotTargetSelect from './Bot2BotTargetSelect.vue'
import { bot2botTaskData } from './task'

const props = defineProps<{ item: { task: Record<string, unknown> }, index: number }>()
defineEmits<{ remove: [], 'move-up': [], 'move-down': [] }>()

const store = useAppStore()
const { t, te } = useI18n()
const data = computed(() => bot2botTaskData(props.item, 'event'))

const eventItems = computed(() => {
  const names = new Set(store.getBot2Bot?.events ?? [])
  // A hand-written event stays selected.
  if (data.value.event) names.add(data.value.event)
  return Array.from(names, value => ({ value, title: bot2botEventLabel(value, t, te) }))
    .sort((a, b) => a.title.localeCompare(b.title))
})
</script>
