import { getWebsocketClient } from '@/plugins/websocketInstance'

/**
 * Websocket request that unwraps the result and throws on API errors.
 */
export async function backendRequest<T = any>(method: string, params: Record<string, any> = {}, timeout = 30_000): Promise<T> {
  const client = getWebsocketClient()
  if (!client) throw new Error('websocket is not connected')

  const response: any = await client.request(method, params, timeout)
  const error = response?.error ?? response?.params?.error
  if (error) throw new Error(String(error?.message ?? error))

  return (response?.params ?? response) as T
}
