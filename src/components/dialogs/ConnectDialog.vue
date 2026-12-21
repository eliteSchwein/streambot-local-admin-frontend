<script lang="ts" setup>
import { computed } from "vue"
import { storeToRefs } from "pinia"
import { useAppStore } from "@/stores/app"

const props = defineProps<{
  backendReady: boolean
}>()

const appStore = useAppStore()
const { isWebsocketConnecting, isWebsocketConnected } = storeToRefs(appStore)

const dialogVisible = computed(() => !isWebsocketConnected.value)
</script>

<template>
  <v-dialog
    width="500"
    :model-value="dialogVisible"
    persistent
  >
    <v-card v-if="dialogVisible" :loading="backendReady && isWebsocketConnecting">
      <template v-if="!backendReady">
        <v-toolbar
          flat
          density="comfortable"
          color="warning"
        >
          <v-toolbar-title class="d-flex align-center">
            {{ $t('connectDialog.startup.title') }}
          </v-toolbar-title>
        </v-toolbar>

        <v-card-text>
          <div class="mb-4">
            {{ $t('connectDialog.startup.text') }}
          </div>

          <div role="status">{{ $t('connectDialog.startup.waiting') }}</div>
        </v-card-text>
      </template>

      <template v-else>
        <v-toolbar
          flat
          density="comfortable"
          color="warning"
        >
          <v-toolbar-title class="d-flex align-center">
            {{
              isWebsocketConnecting
                ? $t('connectDialog.reconnecting')
                : $t('connectDialog.connectionLost')
            }}
          </v-toolbar-title>
        </v-toolbar>

        <v-card-text>
          {{ $t('connectDialog.connectionLostText') }}
        </v-card-text>
      </template>
    </v-card>
  </v-dialog>
</template>
