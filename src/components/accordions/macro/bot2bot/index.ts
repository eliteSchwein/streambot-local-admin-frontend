export { default as Bot2BotTargetSelect } from './Bot2BotTargetSelect.vue'
export { default as MacroBot2BotAlertTaskAccordion } from './MacroBot2BotAlertTaskAccordion.vue'
export { default as MacroBot2BotMacroTaskAccordion } from './MacroBot2BotMacroTaskAccordion.vue'
export { default as MacroBot2BotEventTaskAccordion } from './MacroBot2BotEventTaskAccordion.vue'

import type { MacroTaskPresetRegistration } from '../preset-registry-types'

export const bot2botMacroTaskPresets: MacroTaskPresetRegistration[] = [
  {
    path: [
      { titleKey: "macro.presets.bot2bot.title", icon: "mdi-robot-outline" },
    ],
    titleKey: "macro.presets.bot2bot.alert",
    icon: "mdi-bell-ring",
    order: 146,
    create: () => ({ type: 'task', task: { channel: 'bot2bot', method: 'alert', data: { to: 'all', asset: '', message: '', speak: false } } }),
  },
  {
    path: [
      { titleKey: "macro.presets.bot2bot.title", icon: "mdi-robot-outline" },
    ],
    titleKey: "macro.presets.bot2bot.macro",
    icon: "mdi-play-network-outline",
    order: 147,
    create: () => ({ type: 'task', task: { channel: 'bot2bot', method: 'macro', data: { to: 'all', macro: '', variables: {} } } }),
  },
  {
    path: [
      { titleKey: "macro.presets.bot2bot.title", icon: "mdi-robot-outline" },
    ],
    titleKey: "macro.presets.bot2bot.event",
    icon: "mdi-lightning-bolt",
    order: 148,
    create: () => ({ type: 'task', task: { channel: 'bot2bot', method: 'event', data: { to: 'all', event: '', variables: {} } } }),
  },
]
