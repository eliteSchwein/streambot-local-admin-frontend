<template>
  <v-menu v-if="connected.length || kicked.length" location="bottom end" :close-on-content-click="false">
    <template #activator="{ props }">
      <v-btn v-bind="props" class="mr-1" color="grey-darken-4" variant="flat" :title="title" :aria-label="title">
        <v-icon icon="mdi-cloud-lock-open-outline" :color="connected.length ? 'info' : undefined" />
        <p class="ml-2 ubuntu-mono" :class="{ 'text-info': connected.length }">{{ connected.length }}</p>
      </v-btn>
    </template>
    <v-list density="compact" min-width="280">
      <template v-for="group in groups" :key="group.label">
        <v-list-subheader>{{ $t(group.label) }}</v-list-subheader>
        <v-list-item
          v-for="moderator in group.moderators"
          :key="moderator.id"
          prepend-icon="mdi-shield-account-outline"
          :title="nameOf(moderator)"
        >
          <template #append>
            <v-btn
              size="small"
              variant="text"
              :icon="group.kick ? 'mdi-account-cancel-outline' : 'mdi-account-reactivate-outline'"
              :color="group.kick ? 'error' : 'success'"
              :title="$t(group.action, { name: nameOf(moderator) })"
              :aria-label="$t(group.action, { name: nameOf(moderator) })"
              :loading="pendingId === moderator.id"
              :disabled="pendingId !== ''"
              @click="setKicked(moderator, group.kick)"
            />
          </template>
        </v-list-item>
      </template>
      <v-list-item v-if="error" class="text-error" role="alert">{{ error }}</v-list-item>
    </v-list>
  </v-menu>
</template>

<script lang="ts">
import { mapState } from 'pinia'
import { useAppStore, type CloudModerator } from '@/stores/app'
import { getWebsocketClient } from '@/plugins/websocketInstance'

export default {
  name: 'NavbarCloudModerators',
  data() {
    return { pendingId: '', error: '' }
  },
  computed: {
    ...mapState(useAppStore, ['getCloudModerators']),
    connected(): CloudModerator[] { return this.getCloudModerators.moderators },
    kicked(): CloudModerator[] { return this.getCloudModerators.kicked },
    groups() {
      return [
        { label: 'navigation.status.cloudModerators', action: 'navigation.status.cloudKick', kick: true, moderators: this.connected },
        { label: 'navigation.status.cloudKicked', action: 'navigation.status.cloudRestore', kick: false, moderators: this.kicked },
      ].filter(group => group.moderators.length)
    },
    title(): string {
      return `${this.$t('navigation.status.cloudModerators')}: ${this.connected.map(this.nameOf).join(', ') || '0'}`
    },
  },
  methods: {
    nameOf(moderator: CloudModerator): string { return moderator.display_name || moderator.login },
    async setKicked(moderator: CloudModerator, kicked: boolean) {
      this.pendingId = moderator.id
      this.error = ''
      try {
        const client = getWebsocketClient()
        if (!client) throw new Error('websocket disconnected')
        const response = await client.request('cloud_kick_moderator', { id: moderator.id, kicked })
        // API errors are part of the result, protocol errors reject the request.
        if (response?.params?.error) throw new Error(String(response.params.error))
      } catch (error: any) {
        this.error = String(error?.error?.message ?? error?.message ?? error)
      } finally {
        this.pendingId = ''
      }
    },
  },
}
</script>
