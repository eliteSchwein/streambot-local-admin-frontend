<template>
  <div>
    <v-combobox
      :model-value="modelValue"
      :items="images"
      :loading="loading"
      :label="label"
      :density="density"
      variant="outlined"
      prepend-inner-icon="mdi-image"
      hide-details
      clearable
      @update:model-value="$emit('update:modelValue', $event ?? undefined)"
    >
      <template #item="{ props: item, item: path }">
        <v-list-item v-bind="item" :title="String(path)">
          <template #prepend>
            <img :src="mediaUrl(store.getRestApi, String(path))" alt="" loading="lazy" class="media-image-field__thumbnail mr-3">
          </template>
        </v-list-item>
      </template>
    </v-combobox>
    <template v-if="modelValue">
      <div v-if="failed === modelValue" class="text-caption text-error mt-1">{{ $t('dashboard.customCards.imageMissing') }}</div>
      <img v-else :src="mediaUrl(store.getRestApi, modelValue)" :alt="modelValue" class="media-image-field__preview mt-2" @error="failed = modelValue">
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAppStore } from '@/stores/app'
import { mediaUrl } from '@/helper/DashboardCards'

withDefaults(defineProps<{
  modelValue?: string
  images: string[]
  loading?: boolean
  label: string
  density?: 'comfortable' | 'compact'
}>(), { modelValue: undefined, density: 'comfortable' })
defineEmits<{ 'update:modelValue': [path: string | undefined] }>()

const store = useAppStore()
/** The path that could not be shown. */
const failed = ref<string>()
</script>

<style scoped>
.media-image-field__thumbnail {
  width: 72px;
  height: 40px;
  border-radius: 4px;
  object-fit: cover;
}

.media-image-field__preview {
  display: block;
  width: 100%;
  max-height: 140px;
  border-radius: 8px;
  background: rgba(0, 0, 0, .3);
  object-fit: contain;
}
</style>
