<template>
  <div class="mt-2">
    <div class="d-flex align-center ga-2">
      <v-progress-circular v-if="!progress" indeterminate size="16" />
      {{ $t('webcam.privacy.installing', { step: install.stage }) }}
    </div>
    <template v-if="progress">
      <v-progress-linear
        :model-value="percent"
        :aria-label="$t('webcam.privacy.installing', { step: install.stage })"
        color="primary"
        height="8"
        rounded
        class="mt-2"
      />
      <div class="text-caption mt-1">
        {{ percent }} % · {{ gigabytes(progress.done) }} / {{ gigabytes(progress.total) }} GB
        <template v-if="eta !== null">· {{ $t('components.downloadEta', { time: formatEta(eta) }) }}</template>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatEta, useDownloadEta } from '@/composables/useDownloadEta'

const props = defineProps<{
  install: {
    stage: string
    /** Bytes; missing for steps without a known size and on older backends. */
    progress?: { done: number; total: number } | null
  }
}>()

const progress = computed(() => props.install.progress ?? null)
const eta = useDownloadEta(() => progress.value)
const percent = computed(() => progress.value ? Math.floor(progress.value.done / progress.value.total * 100) : 0)

function gigabytes(bytes: number): string {
  return (bytes / 1e9).toFixed(1)
}
</script>
