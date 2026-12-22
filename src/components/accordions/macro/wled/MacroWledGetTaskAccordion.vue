<template>
  <MacroTaskAccordionTemplate
    class="macro-wled-get-task-accordion"
    :item="item"
    :index="index"
    icon="mdi-lightbulb-question-outline"
    :title="$t('macro.presets.lights.wledGet')"
    :detail="titleDetail"
    export-prefix="macro_wled_get"
    @remove="$emit('remove')"
    @move-up="$emit('move-up')"
    @move-down="$emit('move-down')"
  >
    <v-row>
      <v-col cols="12" md="6">
        <MacroWledSelect
          v-model="task.data.name"
          :label="$t('macro.cleanup.wledOff.wledDevice')"
        />
      </v-col>

      <v-col cols="12" md="6">
        <v-text-field
          v-model="task.data.key"
          :label="$t('macro.function.fields.variableKey')"
          placeholder="wled_state"
          :hint="$t('macro.cleanup.wledGet.hint')"
          density="comfortable"
          variant="outlined"
          persistent-hint
        />
      </v-col>
    </v-row>
  </MacroTaskAccordionTemplate>
</template>

<script lang="ts">
import MacroTaskAccordionTemplate from '../MacroTaskAccordionTemplate.vue'
import MacroWledSelect from '../../../MacroWledSelect.vue'

export default {
  name: 'MacroWledGetTaskAccordion',

  components: {
    MacroTaskAccordionTemplate,
    MacroWledSelect,
  },

  props: {
    item: { type: Object, required: true },
    index: { type: Number, required: true },
  },

  emits: ['remove', 'move-up', 'move-down'],

  computed: {
    task(): any {
      const task = (this.item as any).task

      task.channel = 'wled'
      task.method = 'get'
      task.data ??= {}
      task.data.name ??= ''
      task.data.key ??= 'wled_state'

      return task
    },

    titleDetail(): string {
      return [this.task.data.name, this.task.data.key]
        .map(value => String(value ?? '').trim())
        .filter(Boolean)
        .join(' → ')
    },
  },
}
</script>
