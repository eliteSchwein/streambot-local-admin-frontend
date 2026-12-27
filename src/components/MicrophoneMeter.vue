<template>
  <div class="meter">
    <div v-for="bar in bars" :key="bar.label" class="meter__row">
      <span class="meter__label text-caption text-medium-emphasis">{{ bar.label }}</span>
      <div
        class="meter__track"
        role="meter"
        :aria-label="bar.label"
        :aria-valuemin="FLOOR"
        :aria-valuemax="0"
        :aria-valuenow="Math.round(Math.max(bar.average, FLOOR))"
        :aria-valuetext="bar.text"
      >
        <div class="meter__level" :style="{ clipPath: `inset(0 ${100 - position(bar.average)}% 0 0)` }" />
        <div v-if="bar.peak > FLOOR" class="meter__peak" :style="{ left: `${position(bar.peak)}%` }" />
        <div v-if="bar.gate !== null" class="meter__gate" :style="{ left: `${position(bar.gate)}%` }" :title="$t('microphones.gate')" />
      </div>
      <span class="meter__value text-caption">{{ bar.text }}</span>
    </div>
    <div v-if="clipping" class="text-caption text-error" role="status">{{ $t('microphones.tooLoud') }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'

/** Average and peak in dB. */
type Level = [number, number]

const props = defineProps<{
  microphoneId: string
  /** Level below which the gate closes, null without a gate. */
  gate: number | null
}>()

const FLOOR = -60
const CLIPPING = -1
/** How long a peak stays visible. */
const PEAK_HOLD_MS = 1200
const RECONNECT_MS = 2000

const { t } = useI18n()
const store = useAppStore()
const input = ref<Level | null>(null)
const output = ref<Level | null>(null)
const heldPeaks = ref({ in: FLOOR, out: FLOOR })
const clipping = ref(false)
const heldSince = { in: 0, out: 0 }
let clippedAt = 0
let socket: WebSocket | undefined
let reconnectTimer: ReturnType<typeof setTimeout> | undefined

const position = (level: number) => Math.min(100, Math.max(0, ((level - FLOOR) / -FLOOR) * 100))

const bars = computed(() => [
  { label: t('microphones.levelIn'), level: input.value, peak: heldPeaks.value.in, gate: props.gate },
  { label: t('microphones.levelOut'), level: output.value, peak: heldPeaks.value.out, gate: null },
].map(({ level, ...bar }) => {
  const average = level?.[0] ?? FLOOR
  return { ...bar, average, text: !level ? '–' : average <= FLOOR ? t('microphones.silent') : `${Math.round(average)} dB` }
}))

function hold(side: 'in' | 'out', peak: number, now: number) {
  if (peak < heldPeaks.value[side] && now - heldSince[side] < PEAK_HOLD_MS) return
  heldPeaks.value[side] = peak
  heldSince[side] = now
}

function show(levels: { in: Level; out: Level }) {
  const now = Date.now()
  input.value = levels.in
  output.value = levels.out
  hold('in', levels.in[1], now)
  hold('out', levels.out[1], now)
  if (Math.max(levels.in[1], levels.out[1]) >= CLIPPING) clippedAt = now
  clipping.value = now - clippedAt < PEAK_HOLD_MS
}

function connect() {
  disconnect()
  const current = new WebSocket(`${String(store.getWebsocket || '').replace(/\/+$/, '')}/microphone/${encodeURIComponent(props.microphoneId)}`)
  socket = current
  current.onmessage = event => {
    try {
      show(JSON.parse(event.data))
    } catch {
      // A frame that cannot be read is replaced by the next one.
    }
  }
  current.onclose = () => {
    reset()
    reconnectTimer = setTimeout(connect, RECONNECT_MS)
  }
}

function disconnect() {
  clearTimeout(reconnectTimer)
  if (!socket) return
  socket.onmessage = null
  socket.onclose = null
  socket.close()
  socket = undefined
}

function reset() {
  input.value = null
  output.value = null
  heldPeaks.value = { in: FLOOR, out: FLOOR }
  clipping.value = false
}

/** The bot only listens to the microphone while the meter is visible. */
function onVisibilityChange() {
  if (document.hidden) {
    disconnect()
    reset()
  } else {
    connect()
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange)
  if (!document.hidden) connect()
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
  disconnect()
})
</script>

<style scoped>
.meter {
  display: grid;
  gap: 6px;
}

.meter__row {
  align-items: center;
  display: grid;
  gap: 8px;
  grid-template-columns: 4.5rem 1fr 4rem;
}

.meter__track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  height: 10px;
  overflow: hidden;
  position: relative;
}

.meter__level {
  background: linear-gradient(to right, rgb(var(--v-theme-success)) 65%, rgb(var(--v-theme-warning)) 85%, rgb(var(--v-theme-error)) 97%);
  inset: 0;
  position: absolute;
  transition: clip-path 60ms linear;
}

.meter__peak,
.meter__gate {
  bottom: 0;
  position: absolute;
  top: 0;
  transform: translateX(-100%);
  width: 2px;
}

.meter__peak {
  background: #fff;
}

.meter__gate {
  background: rgb(var(--v-theme-info));
  width: 3px;
}

.meter__value {
  font-variant-numeric: tabular-nums;
  text-align: right;
}

@media (prefers-reduced-motion: reduce) {
  .meter__level {
    transition: none;
  }
}
</style>
