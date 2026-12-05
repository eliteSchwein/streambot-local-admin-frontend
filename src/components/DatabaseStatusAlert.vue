<template>
  <v-alert
    v-if="!postgres.connected"
    type="warning"
    variant="tonal"
    class="mb-4"
    icon="mdi-database-off-outline"
  >
    <div class="font-weight-medium">{{ $t('database.status.unavailable') }}</div>
    <div class="text-body-2">{{ $t('database.status.hint') }}</div>
    <div v-if="postgres.error" class="text-caption text-medium-emphasis mt-1">{{ postgres.error }}</div>

    <template #append>
      <v-btn variant="text" prepend-icon="mdi-refresh" :loading="reconnecting" @click="reconnect">
        {{ $t('database.status.reconnect') }}
      </v-btn>
    </template>
  </v-alert>
</template>

<script lang="ts">
import { useAppStore } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'

export default {
  name: 'DatabaseStatusAlert',
  data() {
    return { appStore: useAppStore(), reconnecting: false }
  },
  computed: {
    postgres(): { connected: boolean; error: string } {
      const postgres = (this.appStore.getIntegrations as any)?.postgres
      return { connected: Boolean(postgres?.connected), error: String(postgres?.error ?? '') }
    },
  },
  methods: {
    async reconnect() {
      this.reconnecting = true
      try {
        await backendRequest('integrations_postgres_reconnect', {}, 30_000)
      } catch {
        // The status in the alert shows the error.
      } finally {
        this.reconnecting = false
      }
    },
  },
}
</script>
