import { backendRequest } from '@/plugins/backendRequest'

/** `money` and `variable` are changes without an interaction, such as one from the admin panel. */
export type LogSource = 'command' | 'event' | 'channel_point' | 'api' | 'money' | 'variable'
export type LogState = 'finished' | 'cancelled' | 'failed'

export interface MoneyChange {
  id: number
  user_id: string
  login: string
  display_name: string
  currency: string
  currency_name: string
  delta: number
  balance_after: number
  reason: string
  created_at: string
  /** Both sides of a transfer have the same one. */
  transfer_id: string | null
  /** The change that this one takes back. */
  reverts: number | null
  reverted_by: number | null
}

export interface VariableChange {
  key: string
  /** `null`: the variable did not exist. */
  old_value: unknown
  /** `null`: the variable was deleted. */
  new_value: unknown
  is_revert: boolean
  reverted: boolean
  can_revert: boolean
  created_at: string
}

export interface LogEntry {
  key: string
  name: string
  source: LogSource
  state: LogState
  user_id: string | null
  user_name: string
  error: string | null
  created_at: string
  finished_at: string | null
  transactions: MoneyChange[]
  variables: VariableChange[]
}

export type RevertResult =
  | { status: 'okay' }
  | { status: 'insufficient_funds', user_name: string, currency_name: string, available: number, needed: number }

export function loadInteractionLog(params: { search: string, only_money: boolean, only_variables: boolean, limit: number, offset: number }) {
  return backendRequest<{ entries: LogEntry[], more: boolean }>('interaction_log', params)
}

/** `partial` takes what is left when the user has already spent some of it. */
export function revertMoneyChange(id: number, partial: boolean) {
  return backendRequest<RevertResult>('interaction_log_revert', { id, partial })
}

export type VariableRevertResult = { status: 'okay' } | { status: 'changed', current: unknown }

/** `overwrite` puts the old value back even when the variable has changed since. */
export function revertVariableChange(key: string, index: number, overwrite: boolean) {
  return backendRequest<VariableRevertResult>('interaction_log_revert_variable', { key, index, overwrite })
}

/** A value of a variable as text; `missing` is for a variable that does not exist. */
export function variableText(value: unknown, missing: string): string {
  if (value === null || value === undefined) return missing
  if (value === '') return '""'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

export const canRevert = (change: MoneyChange) => change.reverts === null && change.reverted_by === null

/** What a revert of `change` takes back: the change, or both sides of its transfer. */
export function revertedTogether(change: MoneyChange, all: MoneyChange[]): MoneyChange[] {
  return change.transfer_id ? all.filter(other => other.transfer_id === change.transfer_id && other.reverts === null) : [change]
}
