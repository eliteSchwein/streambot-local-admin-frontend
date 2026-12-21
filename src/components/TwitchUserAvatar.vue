<script lang="ts">
const visibilityCallbacks = new Map<Element, () => void>()
const visibilityObserver = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    const reveal = visibilityCallbacks.get(entry.target)
    visibilityCallbacks.delete(entry.target)
    visibilityObserver?.unobserve(entry.target)
    reveal?.()
  }
})
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAppStore } from '@/stores/app'
import { loadTwitchProfileImage } from '@/helper/TwitchProfileImages'

const props = withDefaults(defineProps<{
  userId?: string | number
  login?: string
  imageUrl?: string
  size?: number
  fallbackIcon?: string
}>(), {
  size: 28,
  fallbackIcon: 'mdi-account-outline',
})

const { isWebsocketConnected } = storeToRefs(useAppStore())
const anchor = ref<HTMLElement>()
const visible = ref(false)
const fetchedUrl = ref('')
const loadedUrl = ref('')
const src = computed(() => visible.value ? props.imageUrl || fetchedUrl.value : '')

onMounted(() => {
  const element = anchor.value
  if (!element || !visibilityObserver) {
    visible.value = true
    return
  }
  visibilityCallbacks.set(element, () => { visible.value = true })
  visibilityObserver.observe(element)
})

onBeforeUnmount(() => {
  const element = anchor.value
  if (!element) return
  visibilityCallbacks.delete(element)
  visibilityObserver?.unobserve(element)
})

watch(
  [visible, () => props.userId, () => props.login, () => props.imageUrl, isWebsocketConnected],
  ([shown, userId, login, imageUrl, connected], _, onCleanup) => {
    fetchedUrl.value = ''
    if (!shown || imageUrl || !connected) return

    let active = true
    onCleanup(() => { active = false })
    void loadTwitchProfileImage(String(userId ?? '').trim(), login?.trim()).then(url => {
      if (active) fetchedUrl.value = url
    })
  },
)

watch(src, () => { loadedUrl.value = '' })

function markLoaded(event: Event) {
  loadedUrl.value = (event.currentTarget as HTMLImageElement).getAttribute('src') ?? ''
}
</script>

<template>
  <span ref="anchor" class="user-avatar" aria-hidden="true">
    <v-avatar :size="size" color="grey-darken-3">
      <v-icon :icon="fallbackIcon" :size="Math.round(size * 0.57)" />
      <img
        v-if="src"
        :key="src"
        :src="src"
        alt=""
        loading="lazy"
        decoding="async"
        class="user-avatar__image"
        :class="{ 'user-avatar__image--loaded': loadedUrl === src }"
        @load="markLoaded"
      />
    </v-avatar>
  </span>
</template>

<style scoped>
.user-avatar {
  display: inline-flex;
  flex: none;
}

.user-avatar__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
}

.user-avatar__image--loaded {
  opacity: 1;
}
</style>
