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
