import { getWebsocketClient } from '@/plugins/websocketInstance'
import { useAppStore } from '@/stores/app'

/** A microphone of the device streaming page (`notify_webcam_update`). */
export interface Microphone {
  id: string
  name: string
  /** PulseAudio source name. */
  source: string
  /** 0 to 200 percent. */
  volume: number
  muted: boolean
  noise_reduction: boolean
  /** By how many dB noise gets quieter. */
  noise_strength: number
  /** Hz, 0 = off. */
  low_cut: number
  /** dB, -60 = off. */
  gate: number
  /** 0 to 100 percent. */
  compressor: number
  /** dB */
  bass: number
  /** dB */
  treble: number
  /** ms */
  delay: number
  /** Moderators may change it through the cloud. Missing on older bots. */
  cloud_control?: boolean
  device_present: boolean
}

export interface AudioSource {
  name: string
  description: string
}

/** Calls a webcam API and takes over the new state it answers with. Throws the error of the API. */
export async function requestWebcam(method: string, params: Record<string, unknown> = {}): Promise<any> {
  const client = getWebsocketClient()
  if (!client) throw new Error('websocket disconnected')
  const response = await client.request(method, params, 30_000)
  const result = response?.params
  if (result?.error) throw new Error(String(result.error))
  if (Array.isArray(result?.cameras)) useAppStore().setWebcam(result)
  return result
}
