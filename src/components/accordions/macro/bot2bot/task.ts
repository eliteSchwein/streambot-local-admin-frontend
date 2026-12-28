export type Bot2BotMethod = 'alert' | 'macro' | 'event'

export interface Bot2BotTaskData {
  to?: string | string[] | null
  asset?: string
  message?: string
  speak?: boolean
  locale?: string
  voice?: string
  duration?: string | number
  macro?: string
  event?: string
  variables?: Record<string, unknown>
}

const DATA_KEYS = ['to', 'asset', 'message', 'speak', 'locale', 'voice', 'duration', 'icon', 'macro', 'event', 'variables']

/**
 * The `data` of a bot2bot task. The bot reads the fields of the task itself when there is no `data`,
 * so hand-written fields move there instead of being hidden by an empty object.
 */
export function bot2botTaskData(item: { task: Record<string, unknown> }, method: Bot2BotMethod): Bot2BotTaskData {
  const task = item.task
  task.channel = 'bot2bot'
  task.method = method

  if (!task.data || typeof task.data !== 'object' || Array.isArray(task.data)) {
    const data: Record<string, unknown> = {}
    for (const key of DATA_KEYS) {
      if (task[key] === undefined) continue
      data[key] = task[key]
      delete task[key]
    }
    task.data = data
  }

  return task.data as Bot2BotTaskData
}
