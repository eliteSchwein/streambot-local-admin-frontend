import { backendRequest } from '@/plugins/backendRequest'

const batchSize = 100
const cacheLimit = 1000
const cache = new Map<string, { url: string; expiresAt: number }>()
const pending = new Map<string, { promise: Promise<string>; resolve: (url: string) => void }>()
let loading = false

async function loadPendingImages() {
  while (pending.size > 0) {
    const ids = Array.from(pending.keys()).slice(0, batchSize)
    let avatars: Record<string, string> = {}
    try {
      const result = await backendRequest<{ avatars: Record<string, string> }>('twitch_profile_images', { ids }, 20_000)
      avatars = result.avatars ?? {}
    } catch {
      // The list remains usable with its placeholder icons when Twitch is unavailable.
    }

    for (const id of ids) {
      const url = avatars[id] || ''
      const ttl = url ? 15 * 60_000 : 60_000
      cache.delete(id)
      cache.set(id, { url, expiresAt: Date.now() + ttl })
      const oldest = cache.keys().next().value
      if (cache.size > cacheLimit && oldest !== undefined) cache.delete(oldest)

      pending.get(id)?.resolve(url)
      pending.delete(id)
    }
  }
  loading = false
}

export function loadTwitchProfileImage(id: string, login?: string): Promise<string> {
  if (!/^\d{1,32}$/.test(id)) {
    if (!login) return Promise.resolve('')

    return backendRequest<{ profile_image_url?: string }>('twitch_user_info', { user: login }, 20_000)
      .then(profile => profile?.profile_image_url || '', () => '')
  }

  const cached = cache.get(id)
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.url)

  const existing = pending.get(id)
  if (existing) return existing.promise

  let resolve!: (url: string) => void
  const promise = new Promise<string>(resolveUrl => { resolve = resolveUrl })
  pending.set(id, { promise, resolve })
  if (!loading) {
    loading = true
    queueMicrotask(() => { void loadPendingImages() })
  }

  return promise
}
