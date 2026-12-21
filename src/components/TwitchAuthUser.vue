<template>
  <div v-if="user" class="d-flex align-center ga-3 px-4 pt-2">
    <TwitchUserAvatar
      :user-id="user.user_id"
      :login="user.login"
      :image-url="user.profile_image_url"
      :size="40"
      fallback-icon="mdi-account"
    />

    <div class="overflow-hidden">
      <div class="text-body-1 font-weight-medium text-truncate">{{ displayName }}</div>
      <div v-if="showLogin" class="text-caption text-medium-emphasis text-truncate">@{{ user.login }}</div>
    </div>
  </div>
</template>

<script lang="ts">
import type { PropType } from 'vue'
import TwitchUserAvatar from '@/components/TwitchUserAvatar.vue'

export type TwitchAuthProfile = {
  user_id: string
  login: string
  display_name: string
  profile_image_url: string
}

export default {
  name: 'TwitchAuthUser',
  components: { TwitchUserAvatar },
  props: {
    user: {
      type: Object as PropType<TwitchAuthProfile | null>,
      default: null,
    },
  },
  computed: {
    displayName(): string {
      return this.user?.display_name || this.user?.login || this.user?.user_id || ''
    },
    // Display names only differ from the login in casing for latin names;
    // show the login for localized display names (e.g. Japanese).
    showLogin(): boolean {
      const login = this.user?.login ?? ''
      return Boolean(login) && this.displayName.toLowerCase() !== login.toLowerCase()
    },
  },
}
</script>
