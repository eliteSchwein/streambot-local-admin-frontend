/** The translated name of an event like on the events page, else its config name. */
export function bot2botEventLabel(name: string, t: (key: string) => string, te: (key: string) => boolean): string {
  const key = `events.items.${name}`
  return te(key) ? t(key) : name
}

/** The reason of a failed request, also for rejected JSON-RPC replies. */
export function bot2botErrorText(failure: unknown): string {
  const reply = failure as { error?: string | { message?: string }, message?: string } | null
  const error = typeof reply?.error === 'string' ? reply.error : reply?.error?.message
  return String(error ?? reply?.message ?? failure)
}

type ListChange = { added: string[], removed: string[] }

/** Unsaved changes to the rules of a bot; a missing field is unchanged. */
export interface Bot2BotDraft {
  allow_alerts?: boolean
  allowed_macros?: ListChange
  allowed_events?: ListChange
  forward_events?: ListChange
}

export type Bot2BotKind = 'alert' | 'macro' | 'event'

/** Something sent by hand: the message, the macro name or the event name. */
export interface Bot2BotAction { kind: Bot2BotKind, value: string }

const MAX_RECENT = 6
const recentKey = (id: string) => `bot2bot.recent.${id}`

function isAction(entry: unknown): entry is Bot2BotAction {
  const action = entry as Partial<Bot2BotAction> | null
  return ['alert', 'macro', 'event'].includes(String(action?.kind)) && typeof action?.value === 'string'
}

/** What this browser sent to a bot lately, newest first. */
export function loadRecentActions(id: string): Bot2BotAction[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(recentKey(id)) ?? '[]')
    return Array.isArray(stored) ? stored.filter(isAction).slice(0, MAX_RECENT) : []
  } catch {
    // Blocked or broken storage only costs the shortcuts.
    return []
  }
}

export function addRecentAction(id: string, action: Bot2BotAction): Bot2BotAction[] {
  const others = loadRecentActions(id).filter(entry => entry.kind !== action.kind || entry.value !== action.value)
  const recent = [action, ...others].slice(0, MAX_RECENT)
  try {
    localStorage.setItem(recentKey(id), JSON.stringify(recent))
  } catch {
    // See above.
  }
  return recent
}

const SUPPORT_EVENTS = ['follow', 'sub', 'subgift', 'community_sub', 'cheer', 'raid'].map(name => `event_twitch_${name}`)

/** Groups of events that are picked with one click. */
export const BOT2BOT_EVENT_GROUPS: { key: 'support' | 'twitch' | 'music' | 'obs', icon: string, includes: (event: string) => boolean }[] = [
  { key: 'support', icon: 'mdi-heart-outline', includes: event => SUPPORT_EVENTS.includes(event) },
  { key: 'twitch', icon: 'mdi-twitch', includes: event => event.startsWith('event_twitch_') },
  { key: 'music', icon: 'mdi-music-note', includes: event => event.startsWith('event_music_') },
  { key: 'obs', icon: 'mdi-video-outline', includes: event => event.startsWith('event_obs_') },
]
