import { getWebsocketClient } from '@/plugins/websocketInstance'

/**
 * Websocket request that unwraps the result and throws on API errors.
 */
export async function backendRequest<T = any>(method: string, params: Record<string, any> = {}, timeout = 30_000): Promise<T> {
  const client = getWebsocketClient()
  if (!client) throw new Error('websocket is not connected')

  const response: any = await client.request(method, params, timeout)
  const error = response?.error ?? response?.params?.error
  if (error) {
    // Some endpoints answer {error: true, message: '...'} - never show a bare "true".
    const text = typeof error === 'string'
      ? error
      : (error?.message ?? response?.params?.message ?? response?.message ?? 'request failed')
    throw new Error(String(text))
  }

  return (response?.params ?? response) as T
}
