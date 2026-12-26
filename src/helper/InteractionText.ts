import { i18n } from '@/plugins/i18n'

/** The texts the bot itself writes; everything else was named by the streamer and stays as it is. */
const PATTERNS: Array<[RegExp, string]> = [
  [/^admin panel$/, 'adminPanel'],
  [/^dashboard card: (.+)$/, 'dashboardCard'],
  [/^transfer to (.+)$/, 'transferTo'],
  [/^transfer from (.+)$/, 'transferFrom'],
  [/^command (!.+)$/i, 'command'],
  [/^Command: (!.+)$/, 'command'],
  [/^Channel Point: (.+)$/, 'channelPoint'],
  [/^API Macro: (.+)$/, 'apiMacro'],
  [/^API Asset: (.+)$/, 'apiAsset'],
  [/^API Alert$/, 'apiAlert'],
  [/^macro (add|remove|set|spend)$/, 'macro'],
  [/^(follow|sub|gift_sub|bits|raid) reward$/, 'reward'],
]

/** Translates the name of an interaction or the reason of a money change. */
export function interactionText(text: string): string {
  const { t, te } = i18n.global as unknown as { t: (key: string, values?: Record<string, string>) => string, te: (key: string) => boolean }

  const reverted = text.match(/^revert: (.*)$/)
  if (reverted) return t('interactionLog.texts.revert', { text: interactionText(reverted[1] ?? '') })

  const event = text.match(/^(?:Twitch|Event): (.+)$/)?.[1]?.replace(/ /g, '_')
  if (event) {
    const key = [`events.items.event_twitch_${event}`, `events.items.event_${event}`].find(key => te(key))
    return key ? t(key) : text
  }

  for (const [pattern, name] of PATTERNS) {
    const match = text.match(pattern)
    if (!match) continue
    const value = match[1] ?? ''
    return t(['macro', 'reward'].includes(name) ? `interactionLog.texts.${name}.${value}` : `interactionLog.texts.${name}`, { text: value })
  }
  return text
}
