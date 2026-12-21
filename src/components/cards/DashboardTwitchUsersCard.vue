<template>
  <v-card>
    <v-toolbar flat density="compact">
      <v-toolbar-title class="d-flex align-center ga-2">
        <div class="d-flex align-center ga-2">
          <v-icon icon="mdi-account-group-outline" />
          <DashboardStartupStatus :state="startupState" :title="$t('dashboard.twitchUsers.title')" show-title />
        </div>
      </v-toolbar-title>

    </v-toolbar>

    <v-card-text class="pt-3">
      <v-text-field
        :disabled="Boolean(startupState)"
        v-model="search"
        :label="$t('dashboard.twitchUsers.search')"
        prepend-inner-icon="mdi-magnify"
        clearable
        variant="outlined"
        density="compact"
        hide-details
        class="mb-3"
        @keydown.enter="lookupSearchUser"
      />

      <template v-if="visibleGroups.length">
        <div class="twitch-user-list">
          <div
            v-for="group in visibleGroups"
            :key="group.role"
            class="twitch-user-group"
          >
            <div class="twitch-user-group__header">
              <span>{{ roleGroupLabel(group.role) }}</span>
            </div>

            <v-list density="compact" bg-color="transparent" class="pa-0">
              <v-list-item
                :disabled="Boolean(startupState)"
                v-for="user in group.users"
                :key="`${group.role}:${user.id || user.login}`"
                class="twitch-user-row"
                @click="openUser({ role: group.role, user })"
              >
                <template #prepend>
                  <TwitchUserAvatar
                    :user-id="user.id"
                    :image-url="user.profile_image_url"
                    :fallback-icon="roleIcon(group.role)"
                  />
                </template>

                <v-list-item-title class="text-body-2 font-weight-medium">
                  {{ user.display_name || user.login || user.id }}
                </v-list-item-title>

                <v-list-item-subtitle
                  v-if="user.login && normalizeUserName(user.display_name) !== normalizeUserName(user.login)"
                  class="text-caption"
                >
                  @{{ user.login }}
                </v-list-item-subtitle>

                <template #append>
                  <v-icon icon="mdi-chevron-right" size="18" class="text-medium-emphasis" />
                </template>
              </v-list-item>
            </v-list>
          </div>
        </div>
      </template>

      <template v-else-if="searchQuery">
        <v-alert
          type="info"
          color="grey-darken-3"
          density="compact"
          :text="$t('dashboard.twitchUsers.noResults')"
          class="mb-3"
        />

        <v-btn
          :disabled="Boolean(startupState)"
          block
          color="primary"
          variant="tonal"
          prepend-icon="mdi-account-search-outline"
          :loading="lookupLoading"
          @click="lookupSearchUser"
        >
          {{ $t('dashboard.twitchUsers.lookupUser', { user: searchQuery }) }}
        </v-btn>
      </template>

      <v-alert
        v-else
        type="info"
        color="grey-darken-3"
        density="compact"
        :text="$t('dashboard.twitchUsers.empty')"
      />

      <div v-if="updatedAt" class="text-caption text-medium-emphasis mt-2 text-right">
        {{ $t('dashboard.twitchUsers.updated') }} {{ formatDate(updatedAt) }}
      </div>
    </v-card-text>

    <UserDialog
      v-model="detailsOpen"
      :user="selectedLookup"
      :preview="selectedUser"
      :known-role="selectedRole ?? ''"
    />
  </v-card>
</template>

<script lang="ts">
import DashboardStartupStatus from '@/components/cards/DashboardStartupStatus.vue'
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'
import UserDialog from '@/components/dialogs/UserDialog.vue'
import TwitchUserAvatar from '@/components/TwitchUserAvatar.vue'

type TwitchUserRole = 'streamer' | 'moderator' | 'vip' | 'normal'

type TwitchUser = {
  id?: string
  login?: string
  display_name?: string
  profile_image_url?: string
  [key: string]: any
}

type TwitchUserEntry = {
  role: TwitchUserRole
  user: TwitchUser
}

type TwitchUserGroup = {
  role: TwitchUserRole
  users: TwitchUser[]
}

export default {
  name: 'DashboardTwitchUsersCard',
  components: { DashboardStartupStatus, TwitchUserAvatar, UserDialog },
  props: { startupState: { type: String, default: '' } },

  data() {
    return {
      search: '',
      detailsOpen: false,
      lookupLoading: false,
      selectedUser: null as TwitchUser | null,
      selectedRole: null as TwitchUserRole | null,
      selectedLookup: '',
    }
  },

  computed: {
    ...mapState(useAppStore, ['getTwitchUserList']),

    userList(): any {
      return this.getTwitchUserList ?? {}
    },

    groups(): TwitchUserGroup[] {
      return [
        { role: 'streamer', users: this.normalizeUsers(this.userList?.streamer) },
        { role: 'moderator', users: this.normalizeUsers(this.userList?.moderator) },
        { role: 'vip', users: this.normalizeUsers(this.userList?.vips) },
        { role: 'normal', users: this.normalizeUsers(this.userList?.normal) },
      ]
    },

    users(): TwitchUserEntry[] {
      return this.groups.flatMap(group => group.users.map(user => ({ role: group.role, user })))
    },


    updatedAt(): any {
      return this.userList?.updated_at
    },

    searchQuery(): string {
      return String(this.search ?? '').trim()
    },

    visibleGroups(): TwitchUserGroup[] {
      const query = this.searchQuery.toLowerCase()

      return this.groups
        .map(group => ({
          ...group,
          users: group.users
            .filter(user => {
              if (!query) return true
              return [user?.display_name, user?.login, user?.id]
                .some(value => String(value ?? '').toLowerCase().includes(query))
            })
            .sort((a, b) => {
              const left = String(a.display_name ?? a.login ?? '').toLowerCase()
              const right = String(b.display_name ?? b.login ?? '').toLowerCase()
              return left.localeCompare(right)
            }),
        }))
        .filter(group => group.users.length > 0)
    },

  },

  methods: {
    normalizeUsers(value: any): TwitchUser[] {
      if (Array.isArray(value)) return value.filter(user => user && typeof user === 'object')
      if (!value || typeof value !== 'object') return []
      if (value.id || value.login || value.display_name) return [value]
      return Object.values(value).filter((user: any) => user && typeof user === 'object') as TwitchUser[]
    },

    normalizeUserName(value: any) {
      return String(value ?? '').trim().toLowerCase()
    },

    roleIcon(role: TwitchUserRole | null) {
      if (!role) return 'mdi-account-outline'
      return {
        streamer: 'mdi-broadcast',
        moderator: 'mdi-shield-account-outline',
        vip: 'mdi-diamond-stone',
        normal: 'mdi-account-outline',
      }[role] ?? 'mdi-account-outline'
    },

    roleLabel(role: TwitchUserRole) {
      return String(this.$t(`dashboard.twitchUsers.roles.${role}`))
    },

    roleGroupLabel(role: TwitchUserRole) {
      return String(this.$t(`dashboard.twitchUsers.groups.${role}`))
    },

    async openUser(entry: TwitchUserEntry) {
      await this.openUserLookup(entry.user?.id || entry.user?.login || '', entry.user, entry.role)
    },

    async lookupSearchUser() {
      const identifier = this.searchQuery
      if (!identifier || this.lookupLoading) return

      this.lookupLoading = true
      try {
        await this.openUserLookup(identifier, null, null)
      } finally {
        this.lookupLoading = false
      }
    },

    async openUserLookup(identifier: string, user: TwitchUser | null, role: TwitchUserRole | null) {
      const lookup = String(identifier ?? '').trim().replace(/^@+/, '')
      if (!lookup) return

      this.selectedUser = user
      this.selectedRole = role
      this.selectedLookup = lookup
      this.detailsOpen = true
    },

    formatDate(value: any) {
      if (!value) return '—'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return String(value)
      return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date)
    },
  },
}
</script>

<style scoped>
.twitch-user-list {
  max-height: 420px;
  overflow-y: auto;
  overflow-x: hidden;
}

.twitch-user-group + .twitch-user-group {
  margin-top: 10px;
}

.twitch-user-group__header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 8px;
  font-size: .72rem;
  font-weight: 700;
  line-height: 1.25rem;
  letter-spacing: .055em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), .62);
}

.twitch-user-row {
  min-height: 44px;
  padding-inline: 8px;
}

.twitch-user-row :deep(.v-list-item__prepend > .v-list-item__spacer) {
  width: 8px;
}

.twitch-user-row:hover {
  background: rgba(var(--v-theme-on-surface), .055);
}

.min-width-0 {
  min-width: 0;
}
</style>
