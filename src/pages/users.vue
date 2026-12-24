<template>
  <v-card class="overflow-auto mx-auto" max-height="100%" elevation="0" color="transparent" max-width="100%">
    <v-card-title class="d-flex flex-wrap align-center justify-space-between ga-2 px-3 pt-3">
      <div class="d-flex align-center ga-2">
        <v-icon icon="mdi-account-group-outline" />
        <span>{{ $t('database.users.title') }}</span>
      </div>

      <v-btn
        prepend-icon="mdi-restore"
        variant="tonal"
        :disabled="!hasPostgresConnected"
        :loading="resetting"
        @click="resetGreetings"
      >
        {{ $t('database.users.resetGreetings') }}
      </v-btn>
    </v-card-title>

    <v-card-text>
      <DatabaseStatusAlert />

      <template v-if="hasPostgresConnected">
        <div class="text-body-2 text-medium-emphasis mb-3">
          {{ $t('database.users.description') }}
        </div>

        <v-row density="compact" class="mb-1">
          <v-col cols="12" md="8">
            <v-text-field
              v-model="search"
              :label="$t('database.users.search')"
              prepend-inner-icon="mdi-magnify"
              clearable
              variant="outlined"
              density="comfortable"
              hide-details
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-select
              v-model="sort"
              :items="sortOptions"
              :label="$t('database.users.sort')"
              variant="outlined"
              density="comfortable"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert
          v-if="errorMessage"
          type="error"
          variant="tonal"
          class="mb-3"
          closable
          :text="errorMessage"
          @click:close="errorMessage = ''"
        />

        <v-data-table-server
          v-model:items-per-page="itemsPerPage"
          v-model:page="page"
          :headers="headers"
          :items="users"
          :items-length="total"
          :loading="loading"
          :no-data-text="$t('database.users.empty')"
          item-value="id"
          class="bg-transparent"
          hover
          @update:options="load()"
          @click:row="(_event: any, row: any) => openUser(row.item)"
        >
          <template #item.display_name="{ item }">
            <div class="d-flex align-center ga-2 py-2">
              <TwitchUserAvatar :user-id="item.id" :image-url="item.profile_image_url" />
              <div>
                <div class="font-weight-medium">{{ item.display_name || item.login || item.id }}</div>
                <div v-if="item.login" class="text-caption text-medium-emphasis">@{{ item.login }}</div>
              </div>
              <McpMarker kind="users" :file="item.id" />
            </div>
          </template>

          <template #item.assets="{ item }">
            <v-chip
              v-if="item.asset_count > 0"
              size="small"
              :color="item.assets_enabled ? 'primary' : 'grey'"
              variant="tonal"
              prepend-icon="mdi-star-outline"
            >
              {{ item.asset_count }}
            </v-chip>
          </template>

          <template #item.balances="{ item }">
            <div class="d-flex flex-wrap ga-1">
              <v-chip
                v-for="currency in getCurrencies"
                :key="currency.key"
                size="small"
                variant="tonal"
              >
                {{ formatNumber(item.balances?.[currency.key] ?? currency.starting_balance) }} {{ currency.name }}
              </v-chip>
            </div>
          </template>

          <template #item.last_seen_at="{ item }">
            {{ formatDate(item.last_seen_at) }}
          </template>
        </v-data-table-server>
      </template>
    </v-card-text>

    <UserDialog
      v-model="dialogOpen"
      :user="selectedUserId"
      :preview="selectedPreview"
      @changed="load()"
      @deleted="load()"
    />
  </v-card>
</template>

<script lang="ts">
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import DatabaseStatusAlert from '@/components/DatabaseStatusAlert.vue'
import UserDialog from '@/components/dialogs/UserDialog.vue'
import TwitchUserAvatar from '@/components/TwitchUserAvatar.vue'

export default {
  name: 'Users',
  components: { DatabaseStatusAlert, TwitchUserAvatar, UserDialog },

  data() {
    return {
      search: '',
      sort: 'last_seen',
      page: 1,
      itemsPerPage: 25,
      users: [] as any[],
      total: 0,
      loading: false,
      resetting: false,
      errorMessage: '',
      dialogOpen: false,
      selectedUserId: '',
      selectedPreview: null as any,
      searchTimer: null as ReturnType<typeof setTimeout> | null,
      liveReloadTimer: null as ReturnType<typeof setTimeout> | null,
      lastLiveReload: 0,
      loadRequest: 0,
    }
  },

  computed: {
    ...mapState(useAppStore, ['getCurrencies', 'getUsersChanged', 'hasPostgresConnected']),

    headers(): any[] {
      return [
        { title: this.$t('database.users.columns.user'), key: 'display_name', sortable: false },
        { title: this.$t('database.users.columns.messages'), key: 'message_count', sortable: false },
        { title: this.$t('database.users.columns.assets'), key: 'assets', sortable: false },
        { title: this.$t('database.users.columns.balances'), key: 'balances', sortable: false },
        { title: this.$t('database.users.columns.lastSeen'), key: 'last_seen_at', sortable: false },
      ]
    },

    sortOptions(): Array<{ title: string; value: string }> {
      return [
        { title: String(this.$t('database.users.sortOptions.lastSeen')), value: 'last_seen' },
        { title: String(this.$t('database.users.sortOptions.messages')), value: 'messages' },
        { title: String(this.$t('database.users.sortOptions.name')), value: 'name' },
      ]
    },
  },

  watch: {
    search() {
      if (this.searchTimer) clearTimeout(this.searchTimer)
      this.searchTimer = setTimeout(() => {
        this.page = 1
        void this.load()
      }, 300)
    },
    sort() {
      this.page = 1
      void this.load()
    },
    hasPostgresConnected(connected: boolean) {
      if (connected) void this.load()
    },
    // Live updates: refresh the visible page, at most every few seconds.
    getUsersChanged() {
      this.scheduleLiveReload()
    },
    getCurrencies() {
      this.scheduleLiveReload()
    },
  },

  beforeUnmount() {
    if (this.searchTimer) clearTimeout(this.searchTimer)
    if (this.liveReloadTimer) clearTimeout(this.liveReloadTimer)
  },

  methods: {
    scheduleLiveReload() {
      if (this.liveReloadTimer) return
      const wait = Math.max(0, 3_000 - (Date.now() - this.lastLiveReload))
      this.liveReloadTimer = setTimeout(() => {
        this.liveReloadTimer = null
        this.lastLiveReload = Date.now()
        void this.load(true)
      }, wait)
    },

    async load(silent = false) {
      if (!this.hasPostgresConnected) return

      // Loads can overlap (paging, search, live updates). Only the newest
      // request may update the table, so an older reply can't overwrite it.
      const request = ++this.loadRequest
      this.loading = !silent
      try {
        const result = await backendRequest('users_list', {
          search: this.search ?? '',
          sort: this.sort,
          limit: this.itemsPerPage,
          offset: (this.page - 1) * this.itemsPerPage,
        })
        if (request !== this.loadRequest) return
        this.users = result?.users ?? []
        this.total = Number(result?.total ?? 0)
        this.errorMessage = ''
      } catch (error: any) {
        if (request !== this.loadRequest) return
        this.errorMessage = error?.message ?? String(error)
      } finally {
        if (request === this.loadRequest) this.loading = false
      }
    },

    openUser(user: any) {
      this.selectedUserId = String(user?.id ?? '')
      this.selectedPreview = user
      this.dialogOpen = true
    },

    async resetGreetings() {
      this.resetting = true
      try {
        await backendRequest('users_reset_greetings')
      } catch (error: any) {
        this.errorMessage = error?.message ?? String(error)
      } finally {
        this.resetting = false
      }
    },

    formatNumber(value: any) {
      return Number(value ?? 0).toLocaleString(this.$i18n.locale)
    },

    formatDate(value: any) {
      if (!value) return ''
      return new Date(value).toLocaleString(this.$i18n.locale, { dateStyle: 'short', timeStyle: 'short' })
    },
  },
}
</script>
