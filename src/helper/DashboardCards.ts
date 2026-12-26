import { getWebsocketClient } from '@/plugins/websocketInstance'

export const CONTROL_TYPES = ['button', 'picker', 'switch', 'slider', 'text', 'color', 'value'] as const
export type DashboardControlType = typeof CONTROL_TYPES[number]
export type DashboardControlValue = string | number | boolean | null

export interface DashboardPickerOption {
  value: string
  label?: string
  /** Path in the media folder. */
  image?: string
  color?: string
}

export interface DashboardControl {
  id: string
  type: DashboardControlType
  label?: string
  icon?: string
  /** Path in the media folder, only for a button. */
  image?: string
  color?: string
  variable?: string
  macro?: string
  options?: DashboardPickerOption[]
  min?: number
  max?: number
  step?: number
}

export interface DashboardCardDefinition {
  name: string
  icon?: string
  controls: DashboardControl[]
}

/** A saved card. The file is its identity: the dashboard layout refers to it. */
export interface DashboardCard extends DashboardCardDefinition {
  file: string
}

export const CONTROL_ICONS: Record<DashboardControlType, string> = {
  button: 'mdi-gesture-tap-button',
  picker: 'mdi-view-grid-outline',
  switch: 'mdi-toggle-switch-outline',
  slider: 'mdi-tune-variant',
  text: 'mdi-form-textbox',
  color: 'mdi-palette',
  value: 'mdi-eye-outline',
}

const CUSTOM_CARD_PREFIX = 'custom:'
export const customCardKey = (file: string) => `${CUSTOM_CARD_PREFIX}${file}`
export const isCustomCardKey = (key: string) => key.startsWith(CUSTOM_CARD_PREFIX)

/** Calls a bot API and answers its result; an error of the API is thrown. */
async function request<T>(method: string, params: Record<string, unknown> = {}, timeout = 10_000): Promise<T> {
  const client = getWebsocketClient()
  if (!client) throw new Error('websocket is not connected')
  const response = await client.request(method, params, timeout).catch((error: any) => {
    throw error instanceof Error ? error : new Error(errorText(error?.error))
  })
  const result = response?.params?.[`result_${method}`] ?? response?.params ?? response?.result ?? response
  if (result?.error) throw new Error(errorText(result.error))
  return result as T
}

function errorText(error: any): string {
  return typeof error === 'string' ? error : String(error?.message ?? 'request failed')
}

export function saveDashboardCard(path: string, card: DashboardCardDefinition) {
  return request<{ path: string, card: DashboardCard }>('dashboard_card_save', { path, card })
}

export function deleteDashboardCard(path: string) {
  return request<{ path: string }>('dashboard_card_delete', { path })
}

/** The answer comes when the macro has finished, which can take a while. */
export function runDashboardControl(card: string, control: string, value: DashboardControlValue) {
  return request<{ value: DashboardControlValue }>('dashboard_card_run', { card, control, value }, 60_000)
}

export function mediaUrl(restApi: string, path: string): string {
  return `${restApi}/${path.split('/').filter(Boolean).map(encodeURIComponent).join('/')}`
}

/** Every picture of the media folder. */
export async function listImages(): Promise<string[]> {
  const found: string[] = []
  let folders = ['']
  for (let depth = 0; folders.length && depth < 8; depth++) {
    const results = await Promise.all(folders.map(path => request<{ files?: any[] }>('media_list', { path }, 15_000)))
    const entries = results.flatMap(result => result.files ?? [])
    found.push(...entries.map(entry => String(entry.path ?? '')).filter(path => /\.(avif|gif|jpe?g|png|svg|webp)$/i.test(path)))
    folders = entries.filter(entry => entry.type === 'folder' || entry.type === 'directory').map(entry => String(entry.path))
  }
  return found.sort((a, b) => a.localeCompare(b))
}

const filled = (text: string | undefined) => text?.trim() || undefined

/** Only the fields that the type of the control has, and only those that are filled in. */
export function cleanCard(card: DashboardCardDefinition): DashboardCardDefinition {
  return {
    name: card.name.trim(),
    icon: filled(card.icon),
    controls: card.controls.map(control => {
      const { type } = control
      return {
        id: control.id.trim(),
        type,
        label: filled(control.label),
        icon: filled(control.icon),
        color: filled(control.color),
        variable: type === 'button' ? undefined : filled(control.variable),
        macro: type === 'value' ? undefined : filled(control.macro),
        ...(type === 'button' && { image: filled(control.image) }),
        ...(type === 'picker' && {
          options: (control.options ?? []).map(option => ({
            value: option.value.trim(), label: filled(option.label), image: filled(option.image), color: filled(option.color),
          })),
        }),
        ...(type === 'slider' && { min: control.min, max: control.max, step: control.step }),
      }
    }),
  }
}
