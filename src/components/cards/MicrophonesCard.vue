<template>
  <v-card color="grey-darken-4" elevation="0">
    <v-card-title class="d-flex align-center justify-space-between ga-2">
      <div class="d-flex align-center ga-2">
        <v-icon icon="mdi-microphone" />
        <span>{{ $t('microphones.title') }}</span>
      </div>
      <v-btn
        color="primary"
        variant="tonal"
        size="small"
        prepend-icon="mdi-plus"
        :disabled="!store.webcam || busy"
        @click="run('webcam_microphone_add')"
      >
        {{ $t('microphones.add') }}
      </v-btn>
    </v-card-title>

    <v-card-text v-if="!store.webcam" class="text-medium-emphasis">
      <v-progress-circular indeterminate size="18" class="mr-2" />
      {{ $t('webcam.loading') }}
    </v-card-text>

    <v-card-text v-else>
      <div class="text-body-2 text-medium-emphasis mb-3">{{ $t('microphones.description') }}</div>

      <v-alert v-if="error" type="error" variant="tonal" density="compact" closable class="mb-3" @click:close="error = ''">
        {{ error }}
      </v-alert>

      <div v-if="!microphones.length" class="text-medium-emphasis text-body-2 py-4 text-center">
        {{ sources.length ? $t('microphones.empty') : $t('microphones.noDevices') }}
      </div>

      <v-card
        v-for="microphone in microphones"
        :key="microphone.id"
        class="microphone mb-3 pa-3"
        color="grey-darken-3"
        elevation="0"
      >
        <div class="d-flex align-center ga-2 flex-wrap mb-3">
          <v-btn
            size="small"
            variant="tonal"
            :icon="microphone.muted ? 'mdi-microphone-off' : 'mdi-microphone'"
            :color="microphone.muted ? 'error' : 'success'"
            :title="muteLabel(microphone)"
            :aria-label="muteLabel(microphone)"
            :disabled="busy"
            @click="update(microphone, { muted: !microphone.muted })"
          />
          <span class="text-body-1">{{ microphone.name }}</span>
          <v-chip v-if="!microphone.device_present" size="x-small" variant="tonal" color="warning">
            {{ $t('webcam.deviceMissing') }}
          </v-chip>
          <v-chip size="x-small" variant="tonal" :color="camerasOf(microphone) ? 'info' : 'grey'">
            {{ camerasOf(microphone) ? $t('webcam.usedBy', { name: camerasOf(microphone) }) : $t('microphones.unused') }}
          </v-chip>
        </div>

        <MicrophoneMeter
          v-if="microphone.device_present"
          :key="microphone.id"
          :microphone-id="microphone.id"
          :gate="valueOf(microphone, 'gate') > GATE_OFF ? valueOf(microphone, 'gate') : null"
          class="mb-3"
        />

        <v-slider
          :model-value="valueOf(microphone, 'volume')"
          :label="$t('microphones.volume')"
          :min="0"
          :max="200"
          :step="5"
          prepend-icon="mdi-volume-high"
          color="primary"
          density="compact"
          hide-details
          class="mb-3"
          @update:model-value="setValue(microphone, 'volume', $event)"
        >
          <template #append>
            <span class="microphone__value text-body-2">{{ valueOf(microphone, 'volume') }} %</span>
          </template>
        </v-slider>

        <v-row dense>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="microphone.name"
              :label="$t('webcam.name')"
              density="compact"
              variant="outlined"
              hide-details
              :disabled="busy"
              @change="update(microphone, { name: $event.target.value })"
            />
          </v-col>
          <v-col cols="12" md="6">
            <v-select
              :model-value="microphone.source"
              :items="sourceItems(microphone)"
              :label="$t('microphones.device')"
              density="compact"
              variant="outlined"
              hide-details
              :disabled="busy"
              @update:model-value="update(microphone, { source: $event })"
            />
          </v-col>
        </v-row>

        <div class="d-flex align-center justify-space-between flex-wrap ga-2 mt-2">
          <v-switch
            :model-value="microphone.noise_reduction"
            :label="$t('microphones.noiseReduction')"
            color="primary"
            density="compact"
            hide-details
            inset
            :disabled="busy"
            @update:model-value="update(microphone, { noise_reduction: Boolean($event) })"
          />
          <v-btn color="error" variant="tonal" size="small" prepend-icon="mdi-delete" :disabled="busy" @click="remove(microphone)">
            {{ $t('common.remove') }}
          </v-btn>
        </div>
        <div class="text-caption text-medium-emphasis">{{ $t('microphones.restartHint') }}</div>

        <v-switch
          v-if="microphone.cloud_control !== undefined"
          :model-value="microphone.cloud_control"
          :label="$t('microphones.cloudControl')"
          :hint="$t('microphones.cloudControlHint')"
          persistent-hint
          color="primary"
          density="compact"
          inset
          class="mt-2"
          :disabled="busy"
          @update:model-value="update(microphone, { cloud_control: Boolean($event) })"
        />

        <v-expansion-panels class="mt-3" variant="accordion">
          <v-expansion-panel bg-color="grey-darken-4" elevation="0">
            <v-expansion-panel-title class="px-3">
              <v-icon icon="mdi-tune-vertical" size="small" class="mr-2" />
              {{ $t('microphones.tuning') }}
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <div class="text-caption text-medium-emphasis mb-3">{{ $t('microphones.tuningHint') }}</div>
              <template v-for="control in TUNING" :key="control.key">
                <div v-if="control.key !== 'noise_strength' || microphone.noise_reduction" class="mb-3">
                  <div class="d-flex justify-space-between text-body-2">
                    <span>{{ $t(`microphones.${control.key}`) }}</span>
                    <span>{{ formatValue(control, valueOf(microphone, control.key)) }}</span>
                  </div>
                  <v-slider
                    :model-value="valueOf(microphone, control.key)"
                    :aria-label="$t(`microphones.${control.key}`)"
                    :min="control.min"
                    :max="control.max"
                    :step="control.step"
                    color="primary"
                    density="compact"
                    hide-details
                    @update:model-value="setValue(microphone, control.key, $event)"
                  />
                  <div class="text-caption text-medium-emphasis">{{ $t(`microphones.${control.key}_hint`) }}</div>
                </div>
              </template>
              <v-btn size="small" variant="tonal" prepend-icon="mdi-restore" :disabled="busy" @click="resetTuning(microphone)">
                {{ $t('microphones.reset') }}
              </v-btn>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { requestWebcam, type AudioSource, type Microphone } from '@/helper/WebcamApi'
import { useAppStore } from '@/stores/app'

const { t } = useI18n()
const store = useAppStore()
const busy = ref(false)
const error = ref('')
type NumberKey = 'volume' | 'noise_strength' | 'low_cut' | 'gate' | 'compressor' | 'bass' | 'treble' | 'delay'

interface TuningControl {
  key: NumberKey
  min: number
  max: number
  step: number
  unit: string
  /** Value of a new microphone. */
  initial: number
  /** Value that switches it off. */
  off?: number
}

const GATE_OFF = -60
const TUNING: TuningControl[] = [
  { key: 'noise_strength', min: 3, max: 40, step: 1, unit: 'dB', initial: 12 },
  { key: 'low_cut', min: 0, max: 300, step: 10, unit: 'Hz', initial: 80, off: 0 },
  { key: 'gate', min: GATE_OFF, max: -10, step: 1, unit: 'dB', initial: GATE_OFF, off: GATE_OFF },
  { key: 'compressor', min: 0, max: 100, step: 5, unit: '%', initial: 0, off: 0 },
  { key: 'bass', min: -12, max: 12, step: 1, unit: 'dB', initial: 0 },
  { key: 'treble', min: -12, max: 12, step: 1, unit: 'dB', initial: 0 },
  { key: 'delay', min: 0, max: 1000, step: 10, unit: 'ms', initial: 0, off: 0 },
]

/** Slider values that are not sent yet: only the last one of a movement is, by mouse or by keyboard. */
const dragged = ref<Record<string, number>>({})
const sliderTimers: Record<string, ReturnType<typeof setTimeout>> = {}

const microphones = computed<Microphone[]>(() => store.webcam?.microphones ?? [])
const sources = computed<AudioSource[]>(() => store.webcam?.audio_sources ?? [])

async function run(method: string, params: Record<string, unknown> = {}) {
  busy.value = true
  error.value = ''
  try {
    await requestWebcam(method, params)
  } catch (cause: unknown) {
    error.value = cause instanceof Error ? cause.message : String((cause as { error?: { message?: string } })?.error?.message ?? cause)
  } finally {
    busy.value = false
  }
}

const update = (microphone: Microphone, changes: Partial<Microphone>) => run('webcam_microphone_update', { id: microphone.id, ...changes })

const valueOf = (microphone: Microphone, key: NumberKey) => dragged.value[`${microphone.id}.${key}`] ?? microphone[key]

function setValue(microphone: Microphone, key: NumberKey, value: number) {
  const slider = `${microphone.id}.${key}`
  dragged.value[slider] = value
  clearTimeout(sliderTimers[slider])
  sliderTimers[slider] = setTimeout(async () => {
    await update(microphone, { [key]: value })
    // It can have moved on meanwhile.
    if (dragged.value[slider] === value) delete dragged.value[slider]
  }, 250)
}

const resetTuning = (microphone: Microphone) => update(microphone, Object.fromEntries(TUNING.map(control => [control.key, control.initial])))

function formatValue(control: TuningControl, value: number): string {
  if (value === control.off) return t('microphones.off')
  return `${control.min === -control.max && value > 0 ? '+' : ''}${value} ${control.unit}`
}

function remove(microphone: Microphone) {
  if (window.confirm(t('microphones.removeConfirm', { name: microphone.name }))) void run('webcam_microphone_remove', { id: microphone.id })
}

const muteLabel = (microphone: Microphone) => t(microphone.muted ? 'microphones.unmute' : 'microphones.mute', { name: microphone.name })

const camerasOf = (microphone: Microphone): string => (store.webcam?.cameras ?? [])
  .filter((camera: { microphones?: string[] }) => camera.microphones?.includes(microphone.id))
  .map((camera: { name: string }) => camera.name).join(', ')

/** The connected ones, and the chosen one also while it is unplugged. */
function sourceItems(microphone: Microphone) {
  const items = sources.value.map(source => ({ title: source.description, value: source.name }))
  if (microphone.source && !items.some(item => item.value === microphone.source)) {
    items.unshift({ title: `${t('webcam.deviceMissing')}: ${microphone.source}`, value: microphone.source })
  }
  return items
}
</script>

<style scoped>
.microphone__value {
  min-width: 3.5rem;
  text-align: right;
}
</style>
