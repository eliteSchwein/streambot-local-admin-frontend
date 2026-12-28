<template>
  <MacroTaskAccordionTemplate
    class="macro-bot2bot-macro-task-accordion"
    :item="item"
    :index="index"
    icon="mdi-play-network-outline"
    :title="$t('macro.presets.bot2bot.macro')"
    :detail="data.macro || ''"
    export-prefix="macro_bot2bot_macro"
    @remove="$emit('remove')"
    @move-up="$emit('move-up')"
    @move-down="$emit('move-down')"
  >
    <Bot2BotTargetSelect v-model="data.to" class="mb-3" />

    <v-combobox
      :model-value="data.macro"
      :items="macroNames"
      :label="$t('macro.bot2bot.macroName')"
      :hint="$t('macro.bot2bot.macroHint')"
      :error-messages="data.macro ? '' : $t('macro.bot2bot.noMacro')"
      persistent-hint
      clearable
      prepend-inner-icon="mdi-dialpad"
      density="comfortable"
      variant="outlined"
      class="mb-3"
      @update:model-value="data.macro = String($event ?? '')"
    />

    <MacroApiKeyValueEditor
      v-model="data.variables"
      :label="$t('macro.bot2bot.variables')"
      :add-label="$t('macro.bot2bot.addVariable')"
      :key-label="$t('macro.bot2bot.variableName')"
      :value-label="$t('macro.bot2bot.variableValue')"
    />

    <v-alert type="info" variant="tonal" density="compact" class="mt-3" :text="$t('bot2bot.notes.variables')" />
  </MacroTaskAccordionTemplate>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { filterVisibleMacroNames } from '@/helper/MacroHelper'
import MacroTaskAccordionTemplate from '../MacroTaskAccordionTemplate.vue'
import MacroApiKeyValueEditor from '../api/MacroApiKeyValueEditor.vue'
import Bot2BotTargetSelect from './Bot2BotTargetSelect.vue'
import { bot2botTaskData } from './task'

const props = defineProps<{ item: { task: Record<string, unknown> }, index: number }>()
defineEmits<{ remove: [], 'move-up': [], 'move-down': [] }>()

const store = useAppStore()
const data = computed(() => bot2botTaskData(props.item, 'macro'))
const macroNames = computed(() => filterVisibleMacroNames(Object.keys(store.getMacros ?? {})).sort((a, b) => a.localeCompare(b)))
</script>
