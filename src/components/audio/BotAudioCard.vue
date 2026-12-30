<template>
  <v-card variant="tonal" height="100%">
    <v-card-title class="d-flex align-center flex-wrap ga-2 text-body-1 font-weight-medium">
      <v-icon icon="mdi-robot-outline" size="small" />
      <span class="flex-grow-1 text-truncate">{{ route.name }}</span>
      <v-chip size="small" :color="route.online ? 'success' : undefined">
        {{ $t(route.online ? 'audio.bots.connected' : 'audio.bots.notConnected') }}
      </v-chip>
    </v-card-title>

    <v-card-text>
      <v-alert v-if="route.problem" type="warning" variant="tonal" density="compact" class="mb-3">
        {{ $t('audio.bots.problem', { problem: route.problem }) }}
      </v-alert>

      <section :aria-label="$t('audio.bots.sendTo', { name: route.name })">
        <h3 class="text-subtitle-2"><v-icon icon="mdi-arrow-right" size="small" start />{{ $t('audio.bots.send') }}</h3>
        <div class="bot-audio-volume">
          <v-btn
            density="compact"
            variant="text"
            :icon="route.muted ? 'mdi-volume-variant-off' : 'mdi-volume-source'"
            :color="route.muted ? 'red' : undefined"
            :aria-label="$t(route.muted ? 'audio.bots.unmute' : 'audio.bots.mute')"
            @click="$emit('mute', !route.muted)"
          />
          <v-slider
            :model-value="route.volume"
            :max="1"
            :step="0.01"
            :disabled="route.muted"
            :aria-label="$t('audio.bots.sendVolume')"
            density="compact"
            hide-details
            @update:model-value="$emit('volume', $event)"
          />
          <span class="bot-audio-percent text-caption">{{ percent(route.volume) }}</span>
        </div>
        <div v-for="channel in route.channels" :key="channel.key" class="bot-audio-link">
          <v-checkbox
            :model-value="channel.linked"
            :label="channel.key"
            density="compact"
            hide-details
            @update:model-value="$emit('send', channel.key, Boolean($event))"
          />
          <template v-if="channel.linkVolume !== null">
            <v-slider
              :model-value="channel.linkVolume"
              :max="1"
              :step="0.01"
              :aria-label="$t('audio.bots.linkVolume', { name: channel.key })"
              density="compact"
              hide-details
              @update:model-value="$emit('sendVolume', channel.key, $event)"
            />
            <span class="bot-audio-percent text-caption">{{ percent(channel.linkVolume) }}</span>
          </template>
        </div>
      </section>

      <v-divider class="my-3" />

      <section :aria-label="$t('audio.bots.from', { name: route.name })">
        <h3 class="text-subtitle-2"><v-icon icon="mdi-arrow-left" size="small" start />{{ $t('audio.bots.receive') }}</h3>
        <p v-if="!route.incoming" class="text-body-2 text-medium-emphasis mt-1">{{ $t('audio.bots.nothingReceived') }}</p>
        <template v-else>
          <div class="bot-audio-volume">
            <v-btn
              density="compact"
              variant="text"
              :icon="route.incoming.muted ? 'mdi-volume-variant-off' : 'mdi-volume-source'"
              :color="route.incoming.muted ? 'red' : undefined"
              :aria-label="$t(route.incoming.muted ? 'audio.bots.unmute' : 'audio.bots.mute')"
              @click="$emit('incomingMute', !route.incoming.muted)"
            />
            <v-slider
              :model-value="route.incoming.volume"
              :max="1"
              :step="0.01"
              :disabled="route.incoming.muted"
              :aria-label="$t('audio.bots.receiveVolume')"
              density="compact"
              hide-details
              @update:model-value="$emit('incomingVolume', $event)"
            />
            <span class="bot-audio-percent text-caption">{{ percent(route.incoming.volume) }}</span>
          </div>
          <v-checkbox
            v-for="output in route.incoming.outputs"
            :key="output.key"
            :model-value="output.linked"
            :label="output.label"
            :disabled="output.saving"
            density="compact"
            hide-details
            @update:model-value="$emit('play', output.key, Boolean($event))"
          />
        </template>
      </section>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import type { BotAudioRoute } from '@/helper/BotAudioHelper'

defineProps<{ route: BotAudioRoute }>()
defineEmits<{
  /** What this bot sends to the other one. */
  volume: [volume: number]
  mute: [muted: boolean]
  send: [channel: string, linked: boolean]
  sendVolume: [channel: string, volume: number]
  /** The sound of the other bot here. */
  incomingVolume: [volume: number]
  incomingMute: [muted: boolean]
  play: [output: string, linked: boolean]
}>()

const percent = (volume: number) => `${Math.round(volume * 100)}%`
</script>

<style scoped>
.bot-audio-volume,
.bot-audio-link {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bot-audio-link > :deep(.v-checkbox) {
  flex: 0 0 auto;
  min-width: 110px;
}

.bot-audio-percent {
  min-width: 40px;
  text-align: right;
}
</style>
