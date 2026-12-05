export { default as MacroCurrencyTaskAccordion } from './MacroCurrencyTaskAccordion.vue'

import type { MacroTaskPresetRegistration } from '../preset-registry-types'

const path = [{ titleKey: 'macro.presets.currency.title', icon: 'mdi-cash-multiple' }]

const preset = (method: string, icon: string, order: number, data: Record<string, any> = {}): MacroTaskPresetRegistration => ({
  path,
  titleKey: `macro.final.currency.methods.${method}`,
  icon,
  order,
  create: () => ({
    type: 'task',
    task: { channel: 'currency', method, data: { currency: '', result_variable: 'currency_result', ...data } },
  }),
})

export const currencyMacroTaskPresets: MacroTaskPresetRegistration[] = [
  preset('get', 'mdi-cash-check', 60, { user: '${userId}' }),
  preset('add', 'mdi-cash-plus', 61, { user: '${userId}', amount: 10 }),
  preset('remove', 'mdi-cash-minus', 62, { user: '${userId}', amount: 10 }),
  preset('spend', 'mdi-cash-lock', 63, { user: '${userId}', amount: 10 }),
  preset('set', 'mdi-cash-edit', 64, { user: '${userId}', amount: 0 }),
  preset('transfer', 'mdi-cash-fast', 65, { user: '${userId}', to: '', amount: 10 }),
  preset('top', 'mdi-podium', 66, { limit: 10 }),
]
