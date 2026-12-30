<template>
  <v-row class="audio-page-layout ma-0 pa-0" density="comfortable" no-gutters>
    <v-col cols="12" :lg="yoloboxAudioEnabled ? 8 : 12" class="bot-audio-panel">
      <v-card color="transparent" elevation="0" rounded="0">
        <v-card-title class="d-flex align-center justify-space-between ga-3 flex-wrap">
          <span>{{ $t('audio.title') }}</span>

          <div class="d-flex align-center ga-2 flex-grow-1 justify-end preset-toolbar">
            <v-btn
              v-if="hasBotAudio"
              prepend-icon="mdi-robot-outline"
              color="secondary"
              variant="tonal"
              size="small"
              @click="botAudioDialogOpen = true"
            >
              {{ $t('audio.bots.title') }}
            </v-btn>

            <v-btn
              prepend-icon="mdi-access-point-network"
              color="secondary"
              variant="tonal"
              size="small"
              @click="virtualCableDialogOpen = true"
            >
              {{ $t('audio.virtualCables.manage') }}
            </v-btn>

            <v-autocomplete
              v-model="selectedPreset"
              :items="audioPresetList"
              item-title="name"
              item-value="name"
              :label="$t('audio.presets.selectPreset')"
              prepend-inner-icon="mdi-tune-variant"
              variant="outlined"
              density="compact"
              hide-details
              clearable
              class="preset-select"
              @update:model-value="handlePresetSelection"
            />

            <v-btn
              prepend-icon="mdi-plus"
              variant="tonal"
              size="small"
              @click="openPresetDialog"
            >
              {{ $t('audio.presets.createPreset') }}
            </v-btn>

            <v-btn
              icon="mdi-delete"
              color="warning"
              variant="tonal"
              size="small"
              :disabled="!selectedPreset"
              @click="openPresetDeleteDialog"
            />
          </div>
        </v-card-title>

        <v-card-text>
          <div class="audio-table-wrap">
            <v-table density="compact" class="audio-table" hover>
              <thead>
              <tr>
                <th class="text-left audio-name-column">{{ $t('audio.name') }}</th>
                <th class="text-left audio-volume-column">{{ $t('audio.volumeControl') }}</th>
                <th
                  v-for="output in localOutputs"
                  :key="outputKey(output)"
                  class="text-center audio-output-column"
                >
                  <div
                    class="audio-output-header"
                    :class="{ 'audio-output-header-active': isDefaultOutputActive(output) }"
                    :title="outputTitle(output)"
                  >
                    <v-icon
                      v-if="isDefaultOutput(output)"
                      icon="mdi-star-circle"
                      size="small"
                      class="mr-1"
                    />
                    <span class="text-truncate">{{ outputNumberLabel(output) }}</span>
                  </div>
                </th>
              </tr>
              </thead>

              <tbody>
              <tr v-for="(device, key) in localChannels" :key="key">
                <td class="audio-name-column">
                  <div class="font-weight-medium">{{ key }}</div>
                  <div class="text-caption text-medium-emphasis">
                    {{
                      isPerLinkControl(device)
                        ? $t('audio.perLink.active')
                        : formatPercent(getVolumeValue(String(key), device))
                    }}
                  </div>
                  <v-switch
                    v-if="isPipewireSink(device)"
                    :model-value="isPerLinkControl(device)"
                    :label="$t('audio.perLink.toggle')"
                    color="primary"
                    density="compact"
                    hide-details
                    class="audio-per-link-switch"
                    @update:model-value="setPerLinkControl(String(key), Boolean($event))"
                  />

                  <!-- Links to outputs that are not connected (no column above). -->
                  <div
                    v-if="offlineLinkedOutputs(device).length > 0"
                    class="audio-offline-links"
                  >
                    <div class="audio-offline-links__title">
                      {{ $t('audio.notConnected') }}
                    </div>
                    <div
                      v-for="outputName in offlineLinkedOutputs(device)"
                      :key="outputName"
                      class="audio-offline-link"
                      :title="outputName"
                    >
                      <v-icon icon="mdi-link-variant-off" size="14" class="flex-shrink-0" />
                      <span class="audio-offline-link__text">{{ prettySinkName(outputName) }}</span>
                      <v-btn
                        icon="mdi-close"
                        size="x-small"
                        variant="text"
                        density="compact"
                        class="flex-shrink-0"
                        :title="$t('audio.removeLink')"
                        @click="removeLink(String(key), outputName)"
                      />
                    </div>
                  </div>
                </td>

                <td class="audio-volume-column">
                  <div class="audio-control-row">
                    <v-btn
                      v-if="device.muted"
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-volume-variant-off"
                      color="red"
                      @click="unmute(String(key), device)"
                    />
                    <v-btn
                      v-else
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-volume-source"
                      @click="setVolume(String(key), 0)"
                    />

                    <span
                      v-if="isPerLinkControl(device)"
                      class="text-caption text-medium-emphasis audio-per-link-hint"
                    >
                      {{ $t('audio.perLink.hint') }}
                    </span>

                    <template v-else>
                    <v-btn
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-minus"
                      :disabled="device.muted"
                      @click="stepVolume(String(key), device, -1)"
                    />

                    <v-slider
                      class="audio-slider"
                      hide-details
                      :max="Number(device.max_range ?? 1)"
                      :min="Number(device.min_range ?? 0)"
                      :step="Number(device.steps_range ?? 0.01)"
                      :disabled="device.muted"
                      :model-value="getVolumeValue(String(key), device)"
                      density="compact"
                      @update:modelValue="queueVolume(String(key), Number($event))"
                      @end="flushVolume(String(key))"
                    />

                    <v-btn
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-plus"
                      :disabled="device.muted"
                      @click="stepVolume(String(key), device, 1)"
                    />
                    </template>
                  </div>
                </td>

                <td
                  v-for="output in localOutputs"
                  :key="`${key}-${outputKey(output)}`"
                  class="text-center"
                >
                  <v-checkbox-btn
                    v-if="isVirtualAudioOutput(output) && isPipewireSink(device)"
                    :model-value="virtualCableHasChannel(output, String(key))"
                    :loading="isVirtualCableMappingSaving(output, String(key))"
                    density="compact"
                    class="justify-center"
                    @update:modelValue="toggleVirtualCableChannel(
                      output,
                      String(key),
                      Boolean($event),
                    )"
                  />
                  <v-checkbox-btn
                    v-else-if="isPipewireSink(device)"
                    :model-value="isSinkLinked(device, output, String(key))"
                    density="compact"
                    class="justify-center"
                    @update:modelValue="toggleSinkLink(String(key), output, Boolean($event))"
                  />
                  <span v-else class="text-disabled">—</span>

                  <!-- Per-link volume of this channel -> output link. -->
                  <v-menu
                    v-if="isPerLinkControl(device) && hasLinkVolume(device, output)"
                    :close-on-content-click="false"
                    location="bottom"
                  >
                    <template #activator="{ props: menuProps }">
                      <v-chip
                        v-bind="menuProps"
                        size="x-small"
                        variant="tonal"
                        :color="device.muted ? 'red' : 'primary'"
                        prepend-icon="mdi-tune-vertical"
                        class="audio-link-volume-chip"
                      >
                        {{ formatPercent(getLinkVolumeValue(String(key), device, output)) }}
                      </v-chip>
                    </template>

                    <v-card min-width="280" class="pa-2">
                      <div class="text-caption text-medium-emphasis px-1">
                        {{ key }} → {{ outputLabel(output) }}
                      </div>
                      <div class="audio-control-row">
                        <v-btn
                          density="compact"
                          elevation="0"
                          variant="text"
                          icon="mdi-minus"
                          @click="stepLinkVolume(String(key), device, output, -1)"
                        />
                        <v-slider
                          class="audio-slider"
                          hide-details
                          :max="Number(device.max_range ?? 1)"
                          :min="Number(device.min_range ?? 0)"
                          :step="Number(device.steps_range ?? 0.01)"
                          :model-value="getLinkVolumeValue(String(key), device, output)"
                          density="compact"
                          @update:modelValue="queueLinkVolume(String(key), output, Number($event))"
                          @end="flushLinkVolume(String(key), output)"
                        />
                        <v-btn
                          density="compact"
                          elevation="0"
                          variant="text"
                          icon="mdi-plus"
                          @click="stepLinkVolume(String(key), device, output, 1)"
                        />
                        <span class="text-caption audio-link-volume-percent">
                          {{ formatPercent(getLinkVolumeValue(String(key), device, output)) }}
                        </span>
                      </div>
                    </v-card>
                  </v-menu>
                </td>
              </tr>

              <tr
                v-for="output in localOutputs"
                :key="`output-volume-${outputKey(output)}`"
                class="audio-output-volume-row"
              >
                <td class="audio-name-column">
                  <div class="d-flex align-center ga-1 font-weight-medium">
                    <v-icon
                      v-if="isDefaultOutput(output)"
                      icon="mdi-star-circle"
                      size="small"
                    />
                    <span>{{ outputLabel(output) }}</span>
                  </div>
                  <div class="text-caption text-medium-emphasis">
                    {{ formatPercent(getOutputVolumeValue(output)) }} | {{ outputNumberLabel(output) }}
                  </div>
                  <div
                    v-if="isVirtualAudioOutput(output)"
                    class="d-flex align-center ga-1 mt-1 flex-wrap"
                  >
                    <v-chip
                      size="x-small"
                      color="secondary"
                      variant="tonal"
                    >
                      {{ $t('audio.virtualCables.virtualOutput') }}
                    </v-chip>
                    <span class="text-caption text-medium-emphasis">
                      {{ virtualCableOutputLabel(output) }}
                    </span>
                  </div>
                </td>

                <td class="audio-volume-column">
                  <div class="audio-control-row">
                    <v-btn
                      v-if="isOutputMuted(output)"
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-volume-variant-off"
                      color="red"
                      @click="setOutputMute(output, false)"
                    />
                    <v-btn
                      v-else
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-volume-source"
                      @click="setOutputMute(output, true)"
                    />

                    <v-btn
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-minus"
                      :disabled="isOutputMuted(output)"
                      @click="stepOutputVolume(output, -1)"
                    />

                    <v-slider
                      class="audio-slider"
                      hide-details
                      :max="1"
                      :min="0"
                      :step="0.01"
                      :disabled="isOutputMuted(output)"
                      :model-value="getOutputVolumeValue(output)"
                      density="compact"
                      @update:modelValue="queueOutputVolume(output, Number($event))"
                      @end="flushOutputVolume(output)"
                    />

                    <v-btn
                      density="compact"
                      elevation="0"
                      variant="text"
                      icon="mdi-plus"
                      :disabled="isOutputMuted(output)"
                      @click="stepOutputVolume(output, 1)"
                    />
                  </div>
                </td>

                <td
                  v-if="localOutputs.length > 0"
                  :colspan="localOutputs.length"
                  class="audio-output-route-cell"
                >
                  <svg
                    class="audio-output-route-svg"
                    :viewBox="`0 0 ${localOutputs.length * 100} 48`"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <line
                      class="audio-output-route-line"
                      x1="0"
                      y1="24"
                      :x2="getRouteTargetX(output)"
                      y2="24"
                    />
                    <line
                      v-for="routeIndex in getRouteColumnIndexes(output)"
                      :key="`route-${outputKey(output)}-${routeIndex}`"
                      class="audio-output-route-line"
                      :x1="getRouteColumnX(routeIndex)"
                      :x2="getRouteColumnX(routeIndex)"
                      y1="0"
                      :y2="routeIndex === getOutputIndex(output) ? 24 : 48"
                    />
                  </svg>
                </td>
              </tr>
              </tbody>
            </v-table>
          </div>

          <section v-if="botRoutes.length" class="mt-6" :aria-label="$t('audio.bots.title')">
            <h2 class="text-subtitle-1 mb-2">{{ $t('audio.bots.title') }}</h2>
            <v-row density="comfortable">
              <v-col v-for="route in botRoutes" :key="route.key" cols="12" md="6" xl="4">
                <BotAudioCard
                  :route="route"
                  @volume="withOutput(route.key, output => queueOutputVolume(output, $event))"
                  @mute="withOutput(route.key, output => setOutputMute(output, $event))"
                  @send="(channel, linked) => withOutput(route.key, output => toggleSinkLink(channel, output, linked))"
                  @send-volume="(channel, volume) => withOutput(route.key, output => queueLinkVolume(channel, output, volume))"
                  @incoming-volume="queueVolume(route.incoming?.key ?? '', $event)"
                  @incoming-mute="muteIncoming(route.incoming?.key ?? '', $event)"
                  @play="(output, linked) => playIncoming(route.incoming?.key ?? '', output, linked)"
                />
              </v-col>
            </v-row>
          </section>
        </v-card-text>
      </v-card>

    </v-col>

    <v-col v-if="yoloboxAudioEnabled" cols="12" lg="4" class="yolobox-audio-panel">
      <YoloboxAudio />
    </v-col>
  </v-row>
  <AudioPresetSaveDialog
    v-model="presetDialogOpen"
    v-model:name="presetName"
    v-model:save-all-volumes="presetSaveAllVolumes"
    v-model:volume-tracks="presetVolumeTracks"
    v-model:save-all-mappings="presetSaveAllMappings"
    v-model:mappings="presetMappings"
    :audio-data="getAudioData"
    :audio-outputs="audioOutputList"
    @confirm="savePreset"
  />

  <AudioPresetDeleteConfirmDialog
    v-model="presetDeleteDialogOpen"
    :preset-name="selectedPreset"
    :loading="presetDeleting"
    @confirm="confirmDeletePreset"
  />

  <BotAudioDialog v-model="botAudioDialogOpen" />
  <VirtualAudioCableSettingsDialog
    v-model="virtualCableDialogOpen"
    :settings="getSettings"
    :saving="virtualCableSaving"
    :error-message="virtualCableError"
    @save="saveVirtualAudioCables"
  />
</template>



<script lang="ts">
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'
import AudioPresetSaveDialog from '@/components/dialogs/AudioPresetSaveDialog.vue'
import AudioPresetDeleteConfirmDialog from '@/components/dialogs/AudioPresetDeleteConfirmDialog.vue'
import { prettySinkName } from '@/helper/AudioOutputHelper'
import { getWebsocketClient } from '@/plugins/websocketInstance'
import BotAudioCard from '@/components/audio/BotAudioCard.vue'
import { incomingChannelKey, type BotAudioRoute } from '@/helper/BotAudioHelper'
import BotAudioDialog from '@/components/dialogs/BotAudioDialog.vue'
import VirtualAudioCableSettingsDialog from '@/components/dialogs/VirtualAudioCableSettingsDialog.vue'
import YoloboxAudio from "@/components/yolobox/YoloboxAudio.vue";

type AudioOutput = Record<string, any>

export default {
  components: {
    AudioPresetSaveDialog,
    AudioPresetDeleteConfirmDialog,
    BotAudioCard,
    BotAudioDialog,
    VirtualAudioCableSettingsDialog,
    YoloboxAudio,
  },

  data() {
    return {
      volumeDebounceTimers: {} as Record<string, ReturnType<typeof setTimeout>>,
      linkVolumeDrafts: {} as Record<string, number>,
      linkVolumeTimers: {} as Record<string, ReturnType<typeof setTimeout>>,
      volumeDrafts: {} as Record<string, number>,
      outputVolumeDebounceTimers: {} as Record<string, ReturnType<typeof setTimeout>>,
      outputVolumeDrafts: {} as Record<string, number>,
      presetDialogOpen: false,
      presetDeleteDialogOpen: false,
      presetDeleting: false,
      selectedPreset: '',
      presetName: '',
      presetSaveAllVolumes: true,
      presetVolumeTracks: [] as string[],
      presetSaveAllMappings: true,
      presetMappings: {} as Record<string, string[]>,
      botAudioDialogOpen: false,
      virtualCableDialogOpen: false,
      virtualCableSaving: false,
      virtualCableError: '',
      virtualCableMappingSaving: {} as Record<string, boolean>,
    }
  },

  computed: {
    appStore() {
      return useAppStore()
    },

    ...mapState(useAppStore, [
      'getAudioData',
      'getBot2Bot',
      'getAudioOutput',
      'getAudioOutputs',
      'getAudioPresets',
      'getSettings',
      'getParsedBackendConfig',
      'getYoloboxData',
    ]),

    /** Older bots have no sound for other bots. */
    hasBotAudio(): boolean {
      return (this.getBot2Bot?.peers ?? []).some(peer => peer.audio !== undefined)
    },

    /** The sound of other bots has its own cards, the grid would get too wide with them. */
    localOutputs(): AudioOutput[] {
      return this.audioOutputList.filter(output => !output.remote_bot)
    },

    localChannels(): Record<string, any> {
      return Object.fromEntries(Object.entries(this.getAudioData ?? {}).filter(([, device]: [string, any]) => !device?.remote_bot))
    },

    botRoutes(): BotAudioRoute[] {
      return this.audioOutputList.filter(output => output.remote_bot).map(output => {
        const key = this.outputIdentifier(output)
        const peer = this.getBot2Bot?.peers.find(peer => peer.audio_output === key)
        const incomingKey = incomingChannelKey(key)
        const incoming = (this.getAudioData as Record<string, any> | null)?.[incomingKey]
        return {
          key,
          name: String(output.remote_bot),
          online: Boolean(peer?.lan?.online),
          problem: peer?.audio?.problem ?? '',
          volume: this.getOutputVolumeValue(output),
          muted: this.isOutputMuted(output),
          channels: Object.entries(this.localChannels).filter(([, device]) => this.isPipewireSink(device)).map(([channel, device]) => {
            const linked = this.isSinkLinked(device, output, channel)
            return { key: channel, linked, linkVolume: linked && this.isPerLinkControl(device) ? this.getLinkVolumeValue(channel, device, output) : null }
          }),
          incoming: incoming ? {
            key: incomingKey,
            volume: this.getVolumeValue(incomingKey, incoming),
            muted: Boolean(incoming.muted),
            outputs: this.localOutputs.map(local => ({
              key: this.outputIdentifier(local),
              label: this.outputLabel(local),
              linked: this.isVirtualAudioOutput(local) ? this.virtualCableHasChannel(local, incomingKey) : this.isSinkLinked(incoming, local, incomingKey),
              saving: this.isVirtualAudioOutput(local) && this.isVirtualCableMappingSaving(local, incomingKey),
            })),
          } : null,
        }
      })
    },

    audioOutputList(): AudioOutput[] {
      const payload = this.getAudioOutputs ?? this.getAudioOutput ?? {}

      const outputs = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.outputs)
          ? payload.outputs
          : Array.isArray(payload?.sinks)
            ? payload.sinks
            : Array.isArray(payload?.data)
              ? payload.data
              : Object.entries(payload ?? {}).map(([key, value]: [string, any]) => ({
                id: key,
                ...(typeof value === 'object' && value !== null ? value : { name: String(value) }),
              }))

      return outputs
        .map((output: any, index: number) => ({
          id: output.id ?? output.index ?? output.name ?? output.node_name ?? output.nodeName ?? index,
          ...output,
        }))
        .filter((output: any) => this.outputIdentifier(output) !== '')
    },

    audioPresetList(): any[] {
      return Object.values(this.getAudioPresets ?? {})
        .filter((preset: any) => preset?.name)
        .sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)))
    },

    audioInterfaceOptions(): string[] {
      return Object.keys(this.getAudioData ?? {}).sort((a, b) => a.localeCompare(b))
    },

    pipewireInterfaceOptions(): string[] {
      return Object.entries(this.getAudioData ?? {})
        .filter(([, data]: [string, any]) => data?.pipewire_sink === true || data?.pipewire_sink === 'true')
        .map(([name]) => name)
        .sort((a, b) => a.localeCompare(b))
    },

    hasPresetSelection(): boolean {
      const hasVolumes = this.presetSaveAllVolumes || this.presetVolumeTracks.length > 0
      const hasMappings = this.presetSaveAllMappings ||
        Object.values(this.presetMappings ?? {}).some(
          (outputs: any) => Array.isArray(outputs) && outputs.length > 0,
        )

      return hasVolumes || hasMappings
    },

    yoloboxAudioEnabled(): boolean {
      return Boolean(this.getParsedBackendConfig?.yolobox?.enable && this.getYoloboxData?.MixerList)
    },
  },

  methods: {
    openPresetDialog() {
      this.presetName = ''
      this.presetSaveAllVolumes = true
      this.presetVolumeTracks = []
      this.presetSaveAllMappings = true
      this.presetMappings = {}
      this.presetDialogOpen = true
    },

    savePreset(draft: any = {}) {
      const name = this.presetName.trim()

      const draftPhysicalOutputNames = Array.isArray(draft?.physical_output_names)
        ? draft.physical_output_names
        : []

      if (!name) return

      const includeVolumes =
        this.presetSaveAllVolumes ||
        this.presetVolumeTracks.length > 0 ||
        draftPhysicalOutputNames.length > 0
      const selectedMappingInterfaces = Object.keys(this.presetMappings ?? {})
        .filter((key) => Array.isArray(this.presetMappings[key]) && this.presetMappings[key].length > 0)

      const includeOutputs = this.presetSaveAllMappings || selectedMappingInterfaces.length > 0

      this.sendWebsocket('audio_preset_save', {
        name,
        include_volumes: includeVolumes,
        include_outputs: includeOutputs,
        volume_interfaces: this.presetSaveAllVolumes ? [] : this.presetVolumeTracks,
        output_interfaces: this.presetSaveAllMappings ? [] : selectedMappingInterfaces,
        output_mappings: this.presetSaveAllMappings ? null : this.presetMappings,
        volume_states: draft?.volume_states ?? null,
        physical_output_names: draftPhysicalOutputNames,
        physical_output_states: draft?.physical_output_states ?? null,
      })

      this.presetDialogOpen = false
    },

    applyPreset(name: string) {
      this.sendWebsocket('audio_preset_apply', { name })
    },

    handlePresetSelection(name: string | null) {
      if (!name) return
      this.applyPreset(String(name))
    },

    openPresetDeleteDialog() {
      if (!this.selectedPreset) return
      this.presetDeleteDialogOpen = true
    },

    confirmDeletePreset() {
      if (!this.selectedPreset || this.presetDeleting) return

      this.presetDeleting = true
      this.sendWebsocket('audio_preset_delete', { name: this.selectedPreset })

      window.setTimeout(() => {
        this.presetDeleting = false
        this.presetDeleteDialogOpen = false
        this.selectedPreset = ''
      }, 250)
    },

    presetDescription(preset: any): string {
      const parts: string[] = []

      if (preset?.volumes) {
        parts.push(
          String(this.$t('audio.presets.volumeTracks', {
            count: Object.keys(preset.volumes).length,
          })),
        )
      }

      if (preset?.outputs) {
        parts.push(
          String(this.$t('audio.presets.mappingTracks', {
            count: Object.keys(preset.outputs).length,
          })),
        )
      }

      if (Array.isArray(preset?.virtual_audio_cables)) {
        parts.push(
          String(this.$t('audio.presets.virtualCables', {
            count: preset.virtual_audio_cables.length,
          })),
        )
      }

      return parts.join(' · ')
    },

    clearSelectedPreset() {
      if (this.selectedPreset) {
        this.selectedPreset = ''
      }
    },

    sendWebsocket(method: string, params: Record<string, any> = {}) {
      const client = getWebsocketClient()

      if (!client) {
        console.warn(`websocket is not connected, skipped ${method}`)
        return
      }

      client.send(method, params)
    },

    formatPercent(volume: number): string {
      const safeVolume = Number.isFinite(Number(volume))
        ? Math.max(0, Number(volume))
        : 0

      return `${Math.round(safeVolume * 100)}%`
    },

    clampVolume(volume: number, audioData: any): number {
      const min = Number(audioData.min_range ?? 0)
      const max = Number(audioData.max_range ?? 1)

      return Math.max(min, Math.min(max, volume))
    },

    getVolumeStep(audioData: any): number {
      const step = Number(audioData.steps_range ?? 0.01)

      return Number.isFinite(step) && step > 0 ? step : 0.01
    },

    getVolumeValue(audioInterface: string, audioData: any): number {
      if (this.volumeDrafts[audioInterface] !== undefined) {
        return this.volumeDrafts[audioInterface]
      }

      return Number(audioData.current_volume ?? audioData.default_volume ?? 0)
    },

    stepVolume(audioInterface: string, audioData: any, direction: number) {
      this.clearSelectedPreset()
      const current = this.getVolumeValue(audioInterface, audioData)
      const next = this.clampVolume(current + (this.getVolumeStep(audioData) * direction), audioData)

      this.volumeDrafts[audioInterface] = next
      this.flushVolume(audioInterface)
    },

    queueVolume(audioInterface: string, volume: number) {
      this.clearSelectedPreset()
      this.volumeDrafts[audioInterface] = volume

      if (this.volumeDebounceTimers[audioInterface]) {
        clearTimeout(this.volumeDebounceTimers[audioInterface])
      }

      this.volumeDebounceTimers[audioInterface] = setTimeout(() => {
        this.flushVolume(audioInterface)
      }, 200)
    },

    flushVolume(audioInterface: string) {
      const volume = this.volumeDrafts[audioInterface]

      if (volume === undefined) return

      if (this.volumeDebounceTimers[audioInterface]) {
        clearTimeout(this.volumeDebounceTimers[audioInterface])
        delete this.volumeDebounceTimers[audioInterface]
      }

      delete this.volumeDrafts[audioInterface]
      this.setVolume(audioInterface, volume)
    },

    setVolume(audioInterface: string, volume: number) {
      this.clearSelectedPreset()
      this.sendWebsocket('set_volume', { interface: audioInterface, volume })
    },

    prettySinkName,

    // Linked outputs that are currently not available (e.g. unplugged).
    offlineLinkedOutputs(device: any): string[] {
      if (!this.isPipewireSink(device)) return []
      const linked: string[] = Array.isArray(device?.linked_outputs) ? device.linked_outputs.map(String) : []
      const available = new Set(this.audioOutputList.map((output: AudioOutput) => this.outputIdentifier(output)))
      return linked.filter(name => !available.has(name))
    },

    removeLink(audioInterface: string, outputName: string) {
      this.clearSelectedPreset()
      this.sendWebsocket('link_sink', { interface: audioInterface, output: outputName, linked: false })
    },

    isPerLinkControl(device: any): boolean {
      return device?.per_link_control === true && this.isPipewireSink(device)
    },

    setPerLinkControl(audioInterface: string, enabled: boolean) {
      this.clearSelectedPreset()
      this.sendWebsocket('set_per_link_control', { interface: audioInterface, enabled })
    },

    hasLinkVolume(device: any, output: AudioOutput): boolean {
      const outputName = this.outputIdentifier(output)
      const linkedOutputs = Array.isArray(device?.linked_outputs) ? device.linked_outputs.map(String) : []
      return Boolean(outputName) && linkedOutputs.includes(outputName)
    },

    linkVolumeKey(audioInterface: string, output: AudioOutput): string {
      return `${audioInterface}\u0000${this.outputIdentifier(output)}`
    },

    getLinkVolumeValue(audioInterface: string, device: any, output: AudioOutput): number {
      const draft = this.linkVolumeDrafts[this.linkVolumeKey(audioInterface, output)]
      if (draft !== undefined) return draft

      const volume = Number(device?.link_volumes?.[this.outputIdentifier(output)])
      return Number.isFinite(volume) ? volume : Number(device?.current_volume ?? device?.default_volume ?? 0)
    },

    stepLinkVolume(audioInterface: string, device: any, output: AudioOutput, direction: number) {
      const current = this.getLinkVolumeValue(audioInterface, device, output)
      const next = this.clampVolume(current + (this.getVolumeStep(device) * direction), device)

      this.linkVolumeDrafts[this.linkVolumeKey(audioInterface, output)] = next
      this.flushLinkVolume(audioInterface, output)
    },

    queueLinkVolume(audioInterface: string, output: AudioOutput, volume: number) {
      this.clearSelectedPreset()
      const key = this.linkVolumeKey(audioInterface, output)
      this.linkVolumeDrafts[key] = volume

      if (this.linkVolumeTimers[key]) clearTimeout(this.linkVolumeTimers[key])
      this.linkVolumeTimers[key] = setTimeout(() => this.flushLinkVolume(audioInterface, output), 200)
    },

    flushLinkVolume(audioInterface: string, output: AudioOutput) {
      const key = this.linkVolumeKey(audioInterface, output)
      const volume = this.linkVolumeDrafts[key]
      if (volume === undefined) return

      if (this.linkVolumeTimers[key]) {
        clearTimeout(this.linkVolumeTimers[key])
        delete this.linkVolumeTimers[key]
      }

      delete this.linkVolumeDrafts[key]
      this.clearSelectedPreset()
      this.sendWebsocket('set_link_volume', {
        interface: audioInterface,
        output: this.outputIdentifier(output),
        volume,
      })
    },

    unmute(audioInterface: string, audioData: any) {
      this.setVolume(audioInterface, Number(audioData.current_volume ?? audioData.default_volume ?? audioData.min_range ?? 0))
    },

    outputVolumeKey(output: AudioOutput): string {
      return this.outputIdentifier(output)
    },

    getOutputIndex(output: AudioOutput): number {
      const key = this.outputKey(output)

      return this.localOutputs.findIndex((item: AudioOutput) => this.outputKey(item) === key)
    },

    getRouteColumnX(index: number): number {
      return (index * 100) + 46
    },

    getRouteTargetX(output: AudioOutput): number {
      const index = Math.max(0, this.getOutputIndex(output))

      return this.getRouteColumnX(index)
    },

    getRouteColumnIndexes(output: AudioOutput): number[] {
      const start = this.getOutputIndex(output)

      if (start < 0) return []

      return this.localOutputs
        .map((_output: AudioOutput, index: number) => index)
        .filter((index: number) => index >= start)
    },

    isOutputMuted(output: AudioOutput): boolean {
      return output.muted === true || Number(output.volume ?? 0) === 0
    },

    getOutputFallbackVolume(output: AudioOutput): number {
      const current = Number(output.volume)

      return Number.isFinite(current) && current > 0 ? current : 0.2
    },

    getOutputVolumeValue(output: AudioOutput): number {
      const key = this.outputVolumeKey(output)

      if (this.outputVolumeDrafts[key] !== undefined) {
        return this.outputVolumeDrafts[key]
      }

      const volume = Number(output.volume ?? 0)

      return Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0
    },

    stepOutputVolume(output: AudioOutput, direction: number) {
      this.clearSelectedPreset()
      const current = this.getOutputVolumeValue(output)
      const next = Math.max(0, Math.min(1, current + (0.01 * direction)))

      this.outputVolumeDrafts[this.outputVolumeKey(output)] = next
      this.flushOutputVolume(output)
    },

    queueOutputVolume(output: AudioOutput, volume: number) {
      this.clearSelectedPreset()
      const key = this.outputVolumeKey(output)

      this.outputVolumeDrafts[key] = Math.max(0, Math.min(1, volume))

      if (this.outputVolumeDebounceTimers[key]) {
        clearTimeout(this.outputVolumeDebounceTimers[key])
      }

      this.outputVolumeDebounceTimers[key] = setTimeout(() => {
        this.flushOutputVolume(output)
      }, 200)
    },

    flushOutputVolume(output: AudioOutput) {
      const key = this.outputVolumeKey(output)
      const volume = this.outputVolumeDrafts[key]

      if (volume === undefined) return

      if (this.outputVolumeDebounceTimers[key]) {
        clearTimeout(this.outputVolumeDebounceTimers[key])
        delete this.outputVolumeDebounceTimers[key]
      }

      delete this.outputVolumeDrafts[key]
      this.setOutputVolume(output, volume)
    },

    setOutputVolume(output: AudioOutput, volume: number) {
      this.clearSelectedPreset()
      const outputName = this.outputIdentifier(output)

      if (!outputName) return

      this.sendWebsocket('set_audio_output_volume', { output: outputName, volume })
    },

    setOutputMute(output: AudioOutput, muted: boolean) {
      this.clearSelectedPreset()

      const outputName = this.outputIdentifier(output)
      if (!outputName) return

      this.sendWebsocket('set_audio_output_mute', {
        output: outputName,
        muted,
      })
    },

    isVirtualAudioOutput(output: AudioOutput): boolean {
      return output?.virtual_audio_cable === true ||
        Boolean(output?.virtual_audio_cable_id)
    },

    virtualCableHasChannel(output: AudioOutput, audioInterface: string): boolean {
      const channels = Array.isArray(output?.virtual_audio_cable_channels)
        ? output.virtual_audio_cable_channels.map(String)
        : []

      return channels.includes(String(audioInterface))
    },

    virtualCableOutputLabel(output: AudioOutput): string {
      return String(
        output?.virtual_audio_cable_name ??
        output?.virtual_audio_cable_id ??
        output?.description ??
        output?.name ??
        ''
      )
    },

    virtualCableSettings(): any[] {
      const cables = this.getSettings?.virtual_audio_cables ?? []
      return Array.isArray(cables)
        ? JSON.parse(JSON.stringify(cables))
        : Object.entries(cables ?? {}).map(([id, cable]: [string, any]) => ({
            id,
            ...(cable && typeof cable === 'object' ? cable : {}),
          }))
    },

    async persistVirtualAudioCables(cables: any[]) {
      const client: any = getWebsocketClient()
      if (!client?.request) {
        throw new Error(String(this.$t('audio.virtualCables.websocketUnavailable')))
      }

      const settings = JSON.parse(JSON.stringify(this.getSettings ?? {}))
      settings.virtual_audio_cables = cables.map((cable: any) => ({
        id: String(cable?.id ?? '').trim(),
        name: String(cable?.name ?? '').trim(),
        enabled: cable?.enabled !== false,
        channels: Array.from(new Set(
          (Array.isArray(cable?.channels) ? cable.channels : [])
            .map((channel: any) => String(channel).trim())
            .filter(Boolean),
        )),
      }))

      const response = await client.request('settings_save', settings, 20_000)
      const params = response?.params ?? response
      const saved =
        params?.result_settings_save ??
        params?.settings ??
        params?.data ??
        params

      if (saved?.error) throw new Error(saved.error)

      const effective = saved && typeof saved === 'object'
        ? saved
        : settings

      this.appStore.setSettings(effective)
      return effective
    },

    async saveVirtualAudioCables(cables: any[]) {
      if (this.virtualCableSaving) return

      this.virtualCableSaving = true
      this.virtualCableError = ''

      try {
        await this.persistVirtualAudioCables(cables)
        this.virtualCableDialogOpen = false
      } catch (error: any) {
        this.virtualCableError =
          error?.message ??
          String(this.$t('audio.virtualCables.saveFailed'))
      } finally {
        this.virtualCableSaving = false
      }
    },

    virtualCableMappingKey(output: AudioOutput, audioInterface: string): string {
      return `${String(output?.virtual_audio_cable_id ?? this.outputIdentifier(output))}:${audioInterface}`
    },

    isVirtualCableMappingSaving(output: AudioOutput, audioInterface: string): boolean {
      return Boolean(this.virtualCableMappingSaving[
        this.virtualCableMappingKey(output, audioInterface)
      ])
    },

    async toggleVirtualCableChannel(
      output: AudioOutput,
      audioInterface: string,
      linked: boolean,
    ) {
      const cableId = String(output?.virtual_audio_cable_id ?? '').trim()
      if (!cableId) return

      const key = this.virtualCableMappingKey(output, audioInterface)
      if (this.virtualCableMappingSaving[key]) return

      const cables = this.virtualCableSettings()
      const cable = cables.find(
        (entry: any) => String(entry?.id ?? '').trim() === cableId
      )
      if (!cable) return

      const channels = new Set(
        (Array.isArray(cable.channels) ? cable.channels : [])
          .map((channel: any) => String(channel).trim())
          .filter(Boolean)
      )

      if (linked) channels.add(audioInterface)
      else channels.delete(audioInterface)

      cable.channels = [...channels]

      // Optimistic update so the regular matrix reacts immediately.
      const previousChannels = Array.isArray(output?.virtual_audio_cable_channels)
        ? [...output.virtual_audio_cable_channels]
        : []
      output.virtual_audio_cable_channels = [...channels]
      this.virtualCableMappingSaving[key] = true
      this.clearSelectedPreset()

      try {
        await this.persistVirtualAudioCables(cables)
      } catch (error: any) {
        output.virtual_audio_cable_channels = previousChannels
        this.virtualCableError =
          error?.message ??
          String(this.$t('audio.virtualCables.saveFailed'))
      } finally {
        this.virtualCableMappingSaving[key] = false
      }
    },

    isPipewireSink(device: any): boolean {
      return device?.pipewire_sink === true || device?.pipewire_sink === 'true'
    },

    outputIdentifier(output: AudioOutput): string {
      return String(
        output.name ??
        output.node_name ??
        output.nodeName ??
        output.description ??
        output.id ??
        output.index ??
        ''
      )
    },

    /** Calls `action` with the output a bot card names. */
    withOutput(key: string, action: (output: AudioOutput) => void) {
      const output = this.audioOutputList.find(output => this.outputIdentifier(output) === key)
      if (output) action(output)
    },

    muteIncoming(key: string, muted: boolean) {
      if (muted) this.setVolume(key, 0)
      else this.unmute(key, (this.getAudioData as Record<string, any>)[key])
    },

    playIncoming(key: string, outputKey: string, linked: boolean) {
      this.withOutput(outputKey, output => {
        if (this.isVirtualAudioOutput(output)) void this.toggleVirtualCableChannel(output, key, linked)
        else this.toggleSinkLink(key, output, linked)
      })
    },

    outputKey(output: AudioOutput): string {
      return this.outputIdentifier(output)
    },

    outputLabel(output: AudioOutput): string {
      return String(
        output.description ??
        output.display_name ??
        output.displayName ??
        output.name ??
        output.node_name ??
        output.nodeName ??
        output.id ??
        this.$t('audio.unknownOutput')
      )
    },


    outputNumberLabel(output: AudioOutput): string {
      const index = this.getOutputIndex(output)

      return `${this.$t('audio.output')} ${index >= 0 ? index + 1 : ''}`.trim()
    },

    outputTitle(output: AudioOutput): string {
      const parts = [this.outputLabel(output)]

      if (this.isDefaultOutput(output)) parts.push(String(this.$t('audio.defaultSink')))
      if (this.isDefaultOutputActive(output)) parts.push(String(this.$t('audio.active')))

      return parts.join(' · ')
    },

    isDefaultOutput(output: AudioOutput): boolean {
      return output.is_default === true || output.default === true || output.isDefault === true
    },

    isDefaultOutputActive(output: AudioOutput): boolean {
      const state = String(output.state ?? '').toUpperCase()
      return this.isDefaultOutput(output) && (output.active === true || state === 'RUNNING')
    },

    isSinkLinked(device: any, output: AudioOutput, audioInterface?: string): boolean {
      const outputName = this.outputIdentifier(output)

      if (!outputName) return false

      const interfaceName = audioInterface ? String(audioInterface) : ''
      const linkedOutput = device.linked_output ?? device.actual_linked_output ?? device.audio_output ?? device.output ?? null
      const linkedOutputs = device.linked_outputs ?? device.actual_linked_outputs ?? device.audio_outputs ?? []
      const outputLinkedInterfaces = output.linked_interfaces ?? output.active_interfaces ?? output.interfaces ?? []

      if (String(linkedOutput) === outputName) return true

      if (Array.isArray(linkedOutputs) && linkedOutputs.map(String).includes(outputName)) {
        return true
      }

      if (interfaceName && Array.isArray(outputLinkedInterfaces) && outputLinkedInterfaces.map(String).includes(interfaceName)) {
        return true
      }

      return false
    },

    toggleSinkLink(audioInterface: string, output: AudioOutput, linked: boolean) {
      this.clearSelectedPreset()
      const outputName = this.outputIdentifier(output)

      if (!outputName) return

      this.sendWebsocket('link_sink', {
        interface: audioInterface,
        output: outputName,
        linked,
      })
    },
  },
}
</script>

<style scoped>
.audio-per-link-switch {
  margin-top: 2px;
  margin-left: 8px;
}

.audio-per-link-switch :deep(.v-label) {
  font-size: .75rem;
}

.audio-per-link-hint {
  flex: 1 1 auto;
  min-width: 0;
}

/* Disconnected links: quiet list, long names truncate, remove button stays visible. */
.audio-offline-links {
  margin-top: 6px;
  max-width: 220px;
  padding-left: 8px;
  border-left: 2px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.audio-offline-links__title {
  font-size: .7rem;
  text-transform: uppercase;
  letter-spacing: .04em;
  opacity: .55;
}

.audio-offline-link {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  min-height: 22px;
  opacity: .7;
  transition: opacity .15s ease;
}

.audio-offline-link:hover {
  opacity: 1;
}

.audio-offline-link__text {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: .75rem;
}

.audio-link-volume-chip {
  margin-top: 2px;
  cursor: pointer;
}

.audio-link-volume-percent {
  min-width: 40px;
  text-align: right;
}

.preset-toolbar {
  min-width: min(100%, 520px);
}

.preset-select {
  min-width: 220px;
  max-width: 340px;
}


.audio-page-layout {
  width: 100%;
}

.bot-audio-panel,
.yolobox-audio-panel {
  min-width: 0;
}

.yolobox-audio-panel :deep(.v-row) {
  margin: 0;
}

.yolobox-audio-panel :deep(.v-col) {
  padding: 0;
}

.yolobox-audio-panel :deep(.v-card) {
  width: 100%;
  height: 100%;
}

.audio-table-wrap {
  max-width: 100%;
  overflow-x: auto;
}

.audio-table {
  min-width: 900px;
  background: transparent;
}

.audio-table :deep(table) {
  background: transparent;
}

.audio-table :deep(th) {
  color: rgba(var(--v-theme-on-surface), 0.68);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.audio-name-column {
  min-width: 240px;
  width: 280px;
}

.audio-volume-column {
  min-width: 320px;
  width: 420px;
}

.audio-output-column {
  min-width: 96px;
  width: 112px;
  max-width: 128px;
}

.audio-control-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.audio-slider {
  flex: 1;
}

.audio-slider :deep(.v-slider-thumb__surface),
.audio-slider :deep(.v-slider-thumb),
.audio-slider :deep(.v-slider-track__fill),
.audio-slider :deep(.v-slider-track__background) {
  transition: none !important;
  animation: none !important;
}

.audio-output-header {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  border-radius: 999px;
  padding: 2px 10px;
}

.audio-output-header-active {
  outline: 1px solid currentColor;
  font-weight: 700;
}
.audio-output-route-cell {
  position: relative;
  height: 48px;
  padding: 0 !important;
  overflow: visible;
}

.audio-output-route-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 48px;
  overflow: visible;
  pointer-events: none;
}

.audio-output-route-line {
  stroke: rgb(var(--v-theme-primary));
  stroke-width: 3;
  stroke-linecap: square;
  vector-effect: non-scaling-stroke;
}

.audio-output-volume-row :deep(td) {
  overflow: visible;
}

</style>
