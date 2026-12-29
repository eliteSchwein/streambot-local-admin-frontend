<template>
  <v-card class="overflow-auto mx-auto" max-height="100%" elevation="0" color="transparent" max-width="100%">
    <v-card-title class="d-flex align-center ga-2 px-3 pt-3">
      <v-icon icon="mdi-robot-outline" />
      <div class="text-truncate">{{ $t('bot2bot.title') }}</div>
    </v-card-title>

    <v-card-text>
      <p class="mb-3">{{ $t('bot2bot.intro') }}</p>
      <v-expansion-panels class="mb-4">
        <v-expansion-panel :title="$t('bot2bot.howTitle')">
          <v-expansion-panel-text>
            <ol class="pl-4">
              <li v-for="step in STEPS" :key="step">{{ $t(`bot2bot.steps.${step}`) }}</li>
            </ol>
            <h2 class="text-subtitle-2 mt-4">{{ $t('bot2bot.notesTitle') }}</h2>
            <ul class="pl-4">
              <li v-for="note in NOTES" :key="note">{{ $t(`bot2bot.notes.${note}`) }}</li>
            </ul>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <v-alert v-if="cloudConnected === false && !hasLanPeer" type="info" variant="tonal" density="comfortable" class="mb-4">
        {{ $t('bot2bot.cloudDisconnected') }}
        <RouterLink to="/integrations">{{ $t('navigation.tabs.integrations') }}</RouterLink>
      </v-alert>

      <v-alert v-if="error" type="error" variant="tonal" density="comfortable" class="mb-4" :text="error">
        <template #append>
          <v-btn variant="text" :loading="loading" @click="load">{{ $t('common.refresh') }}</v-btn>
        </template>
      </v-alert>

      <Bot2BotPairing />

      <v-progress-linear v-if="!state && loading" indeterminate color="primary" :aria-label="$t('bot2bot.loading')" />

      <template v-if="state">
        <v-alert v-if="!state.peers.length" type="info" color="grey-darken-3" :text="$t('bot2bot.empty')" />
        <Bot2BotPeerCard
          v-for="peer in state.peers"
          :key="peer.id"
          v-model:draft="drafts[peer.id]"
          :peer="peer"
          :events="state.events"
        />
      </template>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAppStore, type Bot2BotState } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import { bot2botErrorText, type Bot2BotDraft } from '@/helper/Bot2BotHelper'
import Bot2BotPairing from '@/components/bot2bot/Bot2BotPairing.vue'
import Bot2BotPeerCard from '@/components/bot2bot/Bot2BotPeerCard.vue'

const STEPS = ['link', 'allow', 'send', 'automatic'] as const
const NOTES = ['eventRuns', 'twitchSkipped', 'variables'] as const
const CLOUD_POLL_MS = 10_000

const store = useAppStore()
const state = computed(() => store.getBot2Bot)
/** Unsaved input by bot id. */
const drafts = ref<Record<string, Bot2BotDraft | undefined>>({})
const hasLanPeer = computed(() => state.value?.peers.some(peer => peer.lan) ?? false)
const loading = ref(false)
const error = ref('')
/** `null` while unknown. */
const cloudConnected = ref<boolean | null>(null)
let cloudTimer: ReturnType<typeof setInterval> | undefined

async function refreshCloud() {
  if (!store.isWebsocketConnected) return
  try {
    const cloud = await backendRequest<{ connection?: { connected?: boolean } }>('cloud_status')
    cloudConnected.value = Boolean(cloud?.connection?.connected)
  } catch {
    // Only the hint depends on it.
    cloudConnected.value = null
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    store.setBot2Bot(await backendRequest<Bot2BotState>('bot2bot_get'))
  } catch (failure) {
    error.value = bot2botErrorText(failure)
  } finally {
    loading.value = false
  }
}

watch(() => store.isWebsocketConnected, connected => {
  if (!connected) return
  void load()
  void refreshCloud()
}, { immediate: true })

// The list changes when the cloud connects or disconnects.
watch(state, () => void refreshCloud())

onMounted(() => { cloudTimer = setInterval(() => void refreshCloud(), CLOUD_POLL_MS) })
onBeforeUnmount(() => clearInterval(cloudTimer))
</script>
