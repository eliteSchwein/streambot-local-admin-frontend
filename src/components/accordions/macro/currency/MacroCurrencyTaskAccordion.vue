<template>
  <MacroTaskAccordionTemplate
    :item="item"
    :index="index"
    icon="mdi-cash-multiple"
    :title="$t(`macro.final.currency.methods.${task.method}`)"
    :detail="detail"
    export-prefix="macro_currency"
    @remove="$emit('remove')"
    @move-up="$emit('move-up')"
    @move-down="$emit('move-down')"
  >
    <v-row density="comfortable">
      <v-col cols="12" md="6">
        <v-select
          v-model="task.method"
          :items="methodOptions"
          :label="$t('macro.final.currency.method')"
          prepend-inner-icon="mdi-cog-outline"
          variant="outlined"
          hide-details="auto"
        />
      </v-col>
      <v-col cols="12" md="6">
        <v-combobox
          v-model="task.data.currency"
          :items="currencyOptions"
          item-title="title"
          item-value="value"
          :return-object="false"
          :label="$t('macro.final.currency.currency')"
          prepend-inner-icon="mdi-cash"
          variant="outlined"
          hide-details="auto"
        />
      </v-col>

      <v-col v-if="task.method !== 'top'" cols="12" md="6">
        <v-text-field
          v-model="task.data.user"
          :label="$t('macro.final.currency.user')"
          :placeholder="'${userId}'"
          :hint="$t('macro.final.currency.userHint')"
          persistent-hint
          persistent-placeholder
          prepend-inner-icon="mdi-account-outline"
          variant="outlined"
        />
      </v-col>

      <v-col v-if="task.method === 'transfer'" cols="12" md="6">
        <v-text-field
          v-model="task.data.to"
          :label="$t('macro.final.currency.to')"
          prepend-inner-icon="mdi-account-arrow-right-outline"
          variant="outlined"
          hide-details="auto"
        />
      </v-col>

      <v-col v-if="needsAmount" cols="12" md="6">
        <v-text-field
          v-model="task.data.amount"
          :label="$t('macro.final.currency.amount')"
          prepend-inner-icon="mdi-numeric"
          variant="outlined"
          hide-details="auto"
        />
      </v-col>

      <v-col v-if="task.method === 'top'" cols="12" md="6">
        <v-number-input
          v-model="task.data.limit"
          :label="$t('macro.final.currency.limit')"
          :min="1"
          :max="100"
          variant="outlined"
          hide-details="auto"
          control-variant="hidden"
        />
      </v-col>

      <v-col v-if="needsAmount" cols="12" md="6">
        <v-text-field
          v-model="task.data.reason"
          :label="$t('macro.final.currency.reason')"
          prepend-inner-icon="mdi-text-short"
          variant="outlined"
          hide-details="auto"
        />
      </v-col>

      <v-col cols="12" md="6">
        <v-text-field
          v-model="task.data.result_variable"
          :label="$t('macro.final.currency.resultVariable')"
          prepend-inner-icon="mdi-variable"
          variant="outlined"
          hide-details="auto"
        />
      </v-col>

      <v-col cols="12">
        <div class="text-caption text-medium-emphasis">
          {{ $t('macro.final.currency.resultHint', { variable: task.data.result_variable || 'currency_result' }) }}
        </div>
      </v-col>
    </v-row>
  </MacroTaskAccordionTemplate>
</template>

<script lang="ts">
import { useAppStore } from '@/stores/app'
import MacroTaskAccordionTemplate from '../MacroTaskAccordionTemplate.vue'

export const CURRENCY_METHODS = ['get', 'add', 'remove', 'set', 'spend', 'transfer', 'top'] as const

export default {
  name: 'MacroCurrencyTaskAccordion',
  components: { MacroTaskAccordionTemplate },
  props: {
    item: { type: Object, required: true },
    index: { type: Number, required: true },
  },
  emits: ['remove', 'move-up', 'move-down'],
  data() {
    return { appStore: useAppStore() }
  },
  computed: {
    task(): any {
      const task = (this.item as any).task
      task.channel = 'currency'
      if (!CURRENCY_METHODS.includes(task.method)) task.method = 'get'
      task.data = task.data && typeof task.data === 'object' ? task.data : {}
      task.data.result_variable ||= 'currency_result'
      return task
    },
    needsAmount(): boolean {
      return ['add', 'remove', 'set', 'spend', 'transfer'].includes(this.task.method)
    },
    methodOptions(): Array<{ title: string; value: string }> {
      return CURRENCY_METHODS.map(method => ({
        title: String(this.$t(`macro.final.currency.methods.${method}`)),
        value: method,
      }))
    },
    currencyOptions(): Array<{ title: string; value: string }> {
      const currencies: any[] = (this.appStore as any).getCurrencies ?? []
      return currencies.map(currency => ({ title: `${currency.name} (${currency.key})`, value: currency.key }))
    },
    detail(): string {
      const currency = String(this.task.data?.currency ?? '').trim()
      const amount = String(this.task.data?.amount ?? '').trim()
      return [currency, this.needsAmount ? amount : ''].filter(Boolean).join(' · ')
    },
  },
  created() { this.task },
}
</script>
