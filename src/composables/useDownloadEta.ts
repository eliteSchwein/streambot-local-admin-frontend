import { ref, watch, type Ref } from 'vue'

interface Sample {
  time: number
  done: number
}

/** The speed is the average of this time, so a short stall does not make the estimate jump. */
const WINDOW_MS = 20_000
/** Less than this says too little about the speed. */
const MIN_SPAN_MS = 3_000

/** The remaining seconds of a download, or null while they are unknown. `source` returns the bytes so far. */
export function useDownloadEta(source: () => { done: number; total: number } | null): Ref<number | null> {
  const seconds = ref<number | null>(null)
  let samples: Sample[] = []
  let lastTotal = 0

  watch(source, (progress) => {
    const now = performance.now()
    const last = samples[samples.length - 1]
    // Another download has started.
    if (!progress || progress.total !== lastTotal || (last && progress.done < last.done)) {
      samples = []
      seconds.value = null
    }
    lastTotal = progress?.total ?? 0
    if (!progress) return

    samples.push({ time: now, done: progress.done })
    while (samples.length > 2 && now - samples[1].time >= WINDOW_MS) samples.shift()

    const span = now - samples[0].time
    const loaded = progress.done - samples[0].done
    if (span < MIN_SPAN_MS) return
    seconds.value = loaded > 0 ? (progress.total - progress.done) / loaded * span / 1000 : null
  }, { immediate: true })

  return seconds
}

/** For example "45 s", "3 min" or "1 h 20 min". */
export function formatEta(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, Math.ceil(seconds))} s`
  const minutes = Math.ceil(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}
