<script setup lang="ts">
defineProps<{
  state?: string
  title: string
  showTitle?: boolean
}>()
</script>

<template>
  <span
    v-if="state === 'loading'"
    role="status"
    class="d-inline-flex align-center ga-1 min-width-0 text-medium-emphasis"
    :class="{ 'text-caption': !showTitle }"
  >
    <v-progress-circular
      class="flex-shrink-0"
      indeterminate
      aria-hidden="true"
      :size="14"
      :width="2"
    />
    <span class="text-truncate">{{ $t('dashboard.loadingCard', { name: title }) }}</span>
  </span>
  <span v-else-if="showTitle" class="text-truncate">{{ title }}</span>
</template>
