import { i18n } from '@/plugins/i18n'

/** One call of an MCP client. The backend drops entries after some minutes. */
export interface McpActivity {
  id: number
  client: string
  tool: string
  action: 'read' | 'change' | 'delete' | 'run'
  state: 'running' | 'done' | 'failed'
  /** The client is still at it: the call runs, or it read or changed this moments ago. */
  active: boolean
  time: string
  /** Prefix of the file APIs (`macro`, `commands`, ...), `variable` or a page (`music`, `system`, ...). */
  kind?: string
  /** File, macro name or variable key. */
  path?: string
  detail?: string
}

const COLORS = { read: 'info', change: 'warning', delete: 'deep-orange', run: 'purple-lighten-2' }
const ACTIVE_LABELS = { read: 'reading', change: 'editing', delete: 'deleting', run: 'running' }
const ICONS = { read: 'mdi-eye-outline', change: 'mdi-pencil-outline', delete: 'mdi-delete-outline', run: 'mdi-play-outline' }

export const activityColor = (entry: McpActivity) => entry.state === 'failed' ? 'error' : COLORS[entry.action]
export const activityIcon = (entry: McpActivity) => entry.state === 'failed' ? 'mdi-alert-circle-outline' : ICONS[entry.action]
export const activityTime = (entry: McpActivity) => new Date(entry.time).toLocaleTimeString(i18n.global.locale.value, { hour: '2-digit', minute: '2-digit' })
export function activityLabel(entry: McpActivity): string {
  const key = entry.active ? ACTIVE_LABELS[entry.action] : entry.state === 'failed' ? 'failed' : entry.action
  return String(i18n.global.t(`mcpActivity.${key}`, { client: entry.client, time: activityTime(entry) }))
}

/** What an entry is about: viewers by their name, everything else by its path. */
export const activityTarget = (entry: McpActivity) => entry.kind === 'users' ? entry.detail ?? entry.path : entry.path ?? entry.detail

/** The entry that says most: what goes on now before what is over, a change before having been read. */
export function mostRelevant(entries: McpActivity[]): McpActivity | undefined {
  const active = entries.filter(entry => entry.active)
  const candidates = active.length ? active : entries
  return candidates.find(entry => entry.action !== 'read') ?? candidates[0]
}

/** Whether `entry` is about the item with this file and name. A macro is run by its name. */
export function concerns(entry: McpActivity, kind: string, file: string | undefined, name: string | undefined): boolean {
  if (!entry.path) return false
  if (entry.kind !== kind) return false
  if (entry.path === file || entry.path === name) return true
  // Items without a file are named like it.
  return !file && entry.path.replace(/\.(ya?ml|json)$/i, '') === name
}

/** Whether `entry` is about this event: itself, or the macro or asset with its name. */
export function concernsEvent(entry: McpActivity, name: string, macroFile: string | undefined): boolean {
  if (entry.kind === 'assets') return entry.path?.split('/').pop()?.replace(/\.(ya?ml|json)$/i, '') === name
  return concerns(entry, 'events', undefined, name) || concerns(entry, 'macro', macroFile, name)
}

/** Whether `entry` looked through all events, or all events of this channel. */
export const listsEvents = (entry: McpActivity, channel: string) => entry.kind === 'events' && !entry.path &&
  (entry.tool !== 'list_events' || !entry.detail || entry.detail === channel)
