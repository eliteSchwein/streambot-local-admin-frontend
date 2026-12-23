<template>
  <v-menu v-if="getCloudModerators.length" location="bottom end">
    <template #activator="{ props }">
      <v-btn v-bind="props" class="mr-1" color="grey-darken-4" variant="flat" :title="title" :aria-label="title">
        <v-icon icon="mdi-cloud-lock-open-outline" color="info" />
        <p class="ml-2 ubuntu-mono text-info">{{ getCloudModerators.length }}</p>
      </v-btn>
    </template>
    <v-list density="compact" min-width="220">
      <v-list-subheader>{{ $t('navigation.status.cloudModerators') }}</v-list-subheader>
      <v-list-item
        v-for="moderator in getCloudModerators"
        :key="moderator.id"
        prepend-icon="mdi-shield-account-outline"
        :title="moderator.display_name || moderator.login"
      />
    </v-list>
  </v-menu>
</template>

<script lang="ts">
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'

export default {
  name: 'NavbarCloudModerators',
  computed: {
    ...mapState(useAppStore, ['getCloudModerators']),
    title(): string {
      const names = this.getCloudModerators.map(moderator => moderator.display_name || moderator.login).join(', ')
      return `${this.$t('navigation.status.cloudModerators')}: ${names}`
    },
  },
}
</script>
