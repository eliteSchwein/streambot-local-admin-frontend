<template>
  <v-dialog
    :model-value="modelValue"
    max-width="1280"
    scrollable
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card color="grey-darken-4">
      <v-toolbar flat density="comfortable">
        <v-toolbar-title class="d-flex align-center min-width-0">
          <v-icon icon="mdi-account-outline" class="mr-2" />
          <span class="text-truncate">{{ $t('dashboard.twitchUsers.user') }}</span>
        </v-toolbar-title>

        <v-btn icon="mdi-close" variant="text" @click="close" />
      </v-toolbar>

      <v-progress-linear v-if="twitchLoading || dbLoading" indeterminate color="primary" />

      <v-card-text>
        <v-alert
          v-if="twitchError"
          type="warning"
          variant="tonal"
          density="compact"
          class="mb-4"
          :text="twitchError"
        />

        <v-row>
          <v-col cols="12" md="5" class="user-dialog__left">
            <!-- Twitch profile -->
            <div class="user-dialog__profile mb-4">
              <v-avatar size="88" class="user-dialog__avatar">
                <v-img v-if="twitch?.profile_image_url" :src="twitch.profile_image_url" cover />
                <v-icon v-else :icon="roleIcon(role)" size="38" />
              </v-avatar>

              <div class="min-width-0 flex-grow-1">
                <div class="text-h6 font-weight-medium text-truncate">{{ displayName }}</div>

                <div class="d-flex align-center ga-2 flex-wrap mt-1">
                  <span v-if="login" class="text-body-2 text-medium-emphasis">@{{ login }}</span>
                  <v-chip v-if="role" size="x-small" variant="tonal" :prepend-icon="roleIcon(role)">
                    {{ $t(`dashboard.twitchUsers.roles.${role}`) }}
                  </v-chip>
                  <v-chip v-if="dbUser" size="x-small" variant="tonal" prepend-icon="mdi-message-outline">
                    {{ formatNumber(dbUser.message_count) }} {{ $t('database.users.columns.messages') }}
                  </v-chip>
                </div>

                <div v-if="twitch?.description" class="text-body-2 mt-3 user-dialog__description">
                  {{ twitch.description }}
                </div>
              </div>
            </div>

            <v-row dense class="mb-4">
              <v-col cols="12" sm="6">
                <div class="user-dialog__label">{{ $t('dashboard.twitchUsers.userId') }}</div>
                <div class="text-body-2 ubuntu-mono">{{ userId || '—' }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="user-dialog__label">{{ $t('dashboard.twitchUsers.broadcasterType') }}</div>
                <div class="text-body-2">{{ twitch?.broadcaster_type || $t('dashboard.twitchUsers.none') }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="user-dialog__label">{{ $t('dashboard.twitchUsers.createdAt') }}</div>
                <div class="text-body-2">{{ formatDate(twitch?.created_at) }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="user-dialog__label">{{ $t('dashboard.twitchUsers.followedAt') }}</div>
                <div class="text-body-2">{{ formatDate(twitch?.follow?.followed_at) }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="user-dialog__label">{{ $t('dashboard.twitchUsers.subscription') }}</div>
                <div class="d-flex align-center ga-2 flex-wrap">
                  <span class="text-body-2">{{ subscriptionLabel }}</span>
                  <span v-if="subscriptionMonths !== null" class="text-body-2 text-medium-emphasis">
                    · {{ $t('dashboard.twitchUsers.months', { count: subscriptionMonths }) }}
                  </span>
                  <v-chip v-if="twitch?.subscription?.is_gift" size="x-small" variant="tonal" prepend-icon="mdi-gift-outline">
                    {{ $t('dashboard.twitchUsers.gifted') }}
                  </v-chip>
                </div>
              </v-col>
              <v-col v-if="dbUser" cols="12" sm="6">
                <div class="user-dialog__label">{{ $t('database.users.columns.lastSeen') }}</div>
                <div class="text-body-2">{{ formatDate(dbUser.last_seen_at) }}</div>
              </v-col>
            </v-row>

            <v-divider class="mb-4" />

            <div class="text-subtitle-1 font-weight-medium mb-3 d-flex align-center ga-2">
              <v-icon icon="mdi-shield-account-outline" />
              {{ $t('dashboard.twitchUsers.moderation.title') }}
            </div>

            <v-alert
              v-if="role === 'streamer'"
              type="info"
              color="grey-darken-3"
              density="compact"
              :text="$t('dashboard.twitchUsers.moderation.broadcasterDisabled')"
            />

            <template v-else>
              <v-alert v-if="moderationError" type="error" variant="tonal" density="compact" class="mb-3" :text="moderationError" />
              <v-alert v-if="moderationSuccess" type="success" variant="tonal" density="compact" class="mb-3" :text="moderationSuccess" />

              <v-text-field
                v-model="moderationReason"
                :label="$t('dashboard.twitchUsers.moderation.reason')"
                prepend-inner-icon="mdi-text-box-outline"
                variant="outlined"
                density="compact"
                clearable
                hide-details
                class="mb-3"
              />

              <div class="text-caption text-medium-emphasis mb-2">
                {{ $t('dashboard.twitchUsers.moderation.timeoutDuration') }}
              </div>

              <v-row dense class="mb-1">
                <v-col cols="7" sm="8">
                  <v-number-input
                    v-model="timeoutValue"
                    :min="1"
                    :step="1"
                    control-variant="stacked"
                    variant="outlined"
                    density="compact"
                    hide-details
                  />
                </v-col>
                <v-col cols="5" sm="4">
                  <v-select
                    v-model="timeoutUnit"
                    :items="timeoutUnits"
                    item-title="title"
                    item-value="value"
                    variant="outlined"
                    density="compact"
                    hide-details
                  />
                </v-col>
              </v-row>

              <div class="text-caption text-medium-emphasis mb-3">
                {{ $t('dashboard.twitchUsers.moderation.timeoutHint') }}
              </div>

              <div class="d-flex flex-wrap ga-2">
                <v-btn
                  color="warning"
                  variant="tonal"
                  prepend-icon="mdi-timer-outline"
                  :loading="moderationAction === 'timeout'"
                  :disabled="Boolean(moderationAction) || !login"
                  @click="runModerationAction('timeout')"
                >
                  {{ $t('dashboard.twitchUsers.moderation.timeout') }}
                </v-btn>
                <v-btn
                  color="error"
                  variant="tonal"
                  prepend-icon="mdi-account-cancel-outline"
                  :loading="moderationAction === 'ban'"
                  :disabled="Boolean(moderationAction) || !login"
                  @click="runModerationAction('ban')"
                >
                  {{ $t('dashboard.twitchUsers.moderation.ban') }}
                </v-btn>
                <v-btn
                  variant="tonal"
                  prepend-icon="mdi-account-check-outline"
                  :loading="moderationAction === 'unban'"
                  :disabled="Boolean(moderationAction) || !login"
                  @click="runModerationAction('unban')"
                >
                  {{ $t('dashboard.twitchUsers.moderation.unban') }}
                </v-btn>
              </div>
            </template>
          </v-col>

          <v-col cols="12" md="7">
            <v-expansion-panels v-model="openPanels" multiple variant="accordion">
              <!-- Money -->
              <v-expansion-panel value="money" bg-color="grey-darken-3">
                <v-expansion-panel-title>
                  <div class="d-flex flex-wrap align-center ga-2">
                    <v-icon icon="mdi-cash-multiple" />
                    {{ $t('database.users.tabs.money') }}
                    <v-chip v-for="balance in balances" :key="balance.currency_id" size="x-small" variant="tonal">
                      {{ formatNumber(balance.balance) }} {{ balance.name }}
                    </v-chip>
                  </div>
                </v-expansion-panel-title>
                <v-expansion-panel-text>
                  <DatabaseStatusAlert />

                  <template v-if="hasPostgresConnected">
                    <v-alert
                      v-if="!balances.length"
                      type="info"
                      color="grey-darken-3"
                      :text="$t('database.money.empty')"
                    />

                    <v-row v-for="balance in balances" :key="balance.currency_id" density="compact" class="align-center">
                      <v-col cols="12" sm="4">
                        <div class="text-subtitle-2">{{ balance.name }}</div>
                        <div class="text-h6">{{ formatNumber(balance.balance) }}</div>
                      </v-col>
                      <v-col cols="12" sm="3">
                        <v-number-input
                          v-model="amounts[balance.key]"
                          :label="$t('database.users.amount')"
                          :min="0"
                          variant="outlined"
                          density="compact"
                          hide-details
                          control-variant="hidden"
                        />
                      </v-col>
                      <v-col cols="12" sm="5" class="d-flex flex-wrap ga-1">
                        <v-btn size="small" variant="tonal" color="success" :disabled="saving" @click="changeBalance(balance.key, 'add')">
                          {{ $t('database.users.balanceActions.add') }}
                        </v-btn>
                        <v-btn size="small" variant="tonal" color="error" :disabled="saving" @click="changeBalance(balance.key, 'remove')">
                          {{ $t('database.users.balanceActions.remove') }}
                        </v-btn>
                        <v-btn size="small" variant="tonal" :disabled="saving" @click="changeBalance(balance.key, 'set')">
                          {{ $t('database.users.balanceActions.set') }}
                        </v-btn>
                      </v-col>
                    </v-row>
                    <div v-if="balances.length" class="text-caption text-medium-emphasis mt-2">{{ $t('database.users.balanceHint') }}</div>
                  </template>
                </v-expansion-panel-text>
              </v-expansion-panel>

              <!-- Greeting assets -->
              <v-expansion-panel value="assets" bg-color="grey-darken-3">
                <v-expansion-panel-title>
                  <div class="d-flex align-center ga-2">
                    <v-icon icon="mdi-star-outline" />
                    {{ $t('database.users.tabs.assets') }}
                    <v-chip size="x-small" :color="form.assets_enabled ? 'success' : 'grey'" variant="tonal">
                      {{ form.assets_enabled ? $t('database.users.greetingOn') : $t('database.users.greetingOff') }}
                    </v-chip>
                  </div>
                </v-expansion-panel-title>
                <v-expansion-panel-text>
                  <DatabaseStatusAlert />

                  <template v-if="hasPostgresConnected">
                    <v-alert
                      v-if="!dbUser && !dbLoading"
                      type="info"
                      variant="tonal"
                      density="compact"
                      class="mb-3"
                      :text="$t('database.users.notInDatabase')"
                    />

                    <div class="text-body-2 text-medium-emphasis mb-2">
                      {{ $t('database.users.assetsDescription') }}
                    </div>

                    <v-switch
                      v-model="form.assets_enabled"
                      :label="$t('database.users.assetsEnabled')"
                      color="primary"
                      density="compact"
                      hide-details
                      inset
                      class="mb-4"
                    />

                    <v-alert
                      v-if="form.assets.length && !form.assets_enabled"
                      type="info"
                      variant="tonal"
                      density="compact"
                      class="my-2"
                      :text="$t('database.users.assetsDisabledHint')"
                    />

                    <v-list v-if="form.assets.length" bg-color="transparent" density="compact" class="mb-2">
                      <v-list-item v-for="(entry, index) in form.assets" :key="entry.asset" class="px-0">
                        <template #prepend>
                          <v-checkbox-btn v-model="entry.enabled" :disabled="!form.assets_enabled" />
                        </template>
                        <v-list-item-title>
                          {{ entry.asset }}
                          <v-chip
                            v-if="!assetNames.includes(entry.asset)"
                            size="x-small"
                            color="warning"
                            variant="tonal"
                            class="ml-2"
                          >
                            {{ $t('database.users.assetMissing') }}
                          </v-chip>
                        </v-list-item-title>
                        <template #append>
                          <v-btn icon="mdi-arrow-up" size="small" variant="text" :disabled="index === 0" @click="moveAsset(index, -1)" />
                          <v-btn icon="mdi-arrow-down" size="small" variant="text" :disabled="index === form.assets.length - 1" @click="moveAsset(index, 1)" />
                          <v-btn icon="mdi-delete-outline" size="small" variant="text" color="error" @click="form.assets.splice(index, 1)" />
                        </template>
                      </v-list-item>
                    </v-list>

                    <MacroAssetSelect
                      :model-value="assetToAdd"
                      :label="String($t('database.users.addAsset'))"
                      @update:model-value="addAsset"
                    />

                    <v-textarea
                      v-model="form.notes"
                      :label="$t('database.users.notes')"
                      variant="outlined"
                      density="compact"
                      rows="2"
                      auto-grow
                      hide-details
                      class="mt-4"
                    />
                  </template>
                </v-expansion-panel-text>
              </v-expansion-panel>

              <!-- History -->
              <v-expansion-panel value="history" bg-color="grey-darken-3">
                <v-expansion-panel-title>
                  <div class="d-flex align-center ga-2">
                    <v-icon icon="mdi-history" />
                    {{ $t('database.users.tabs.history') }}
                    <v-chip v-if="transactions.length" size="x-small" variant="tonal">{{ transactions.length }}</v-chip>
                  </div>
                </v-expansion-panel-title>
                <v-expansion-panel-text>
                  <v-alert
                    v-if="!transactions.length"
                    type="info"
                    color="grey-darken-3"
                    :text="$t('database.users.noHistory')"
                  />
                  <v-table v-else density="compact" class="bg-transparent">
                    <thead>
                      <tr>
                        <th>{{ $t('database.users.historyColumns.date') }}</th>
                        <th>{{ $t('database.users.historyColumns.currency') }}</th>
                        <th class="text-right">{{ $t('database.users.historyColumns.change') }}</th>
                        <th class="text-right">{{ $t('database.users.historyColumns.balance') }}</th>
                        <th>{{ $t('database.users.historyColumns.reason') }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="entry in transactions" :key="entry.id">
                        <td>{{ formatDate(entry.created_at) }}</td>
                        <td>{{ currencyName(entry.key) }}</td>
                        <td class="text-right" :class="entry.delta >= 0 ? 'text-success' : 'text-error'">
                          {{ entry.delta >= 0 ? '+' : '' }}{{ formatNumber(entry.delta) }}
                        </td>
                        <td class="text-right">{{ formatNumber(entry.balance_after) }}</td>
                        <td>{{ interactionText(entry.reason) }}</td>
                      </tr>
                    </tbody>
                  </v-table>
                  <div class="text-caption text-medium-emphasis mt-2">{{ $t('database.users.historyHint') }}</div>
                </v-expansion-panel-text>
              </v-expansion-panel>
            </v-expansion-panels>
          </v-col>
        </v-row>

        <v-alert
          v-if="dbError"
          type="error"
          variant="tonal"
          class="mt-4"
          closable
          :text="dbError"
          @click:close="dbError = ''"
        />
      </v-card-text>

      <v-card-actions>
        <v-btn
          v-if="dbUser"
          color="error"
          variant="text"
          prepend-icon="mdi-database-remove-outline"
          @click="confirmDelete = true"
        >
          {{ $t('database.users.delete') }}
        </v-btn>
        <v-spacer />
        <v-btn variant="text" @click="close">{{ $t('common.close') }}</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          prepend-icon="mdi-content-save-outline"
          :loading="saving"
          :disabled="!hasPostgresConnected || !dirty || !userId"
          @click="save"
        >
          {{ $t('common.save') }}
        </v-btn>
      </v-card-actions>
    </v-card>

    <v-dialog v-model="confirmDelete" max-width="420">
      <v-card color="grey-darken-4">
        <v-card-title>{{ $t('database.users.delete') }}</v-card-title>
        <v-card-text>{{ $t('database.users.deleteConfirm', { user: displayName }) }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="confirmDelete = false">{{ $t('common.cancel') }}</v-btn>
          <v-btn color="error" variant="flat" :loading="saving" @click="deleteUser">{{ $t('database.users.delete') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-dialog>
</template>

<script lang="ts">
import type { PropType } from 'vue'
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import { interactionText } from '@/helper/InteractionText'
import DatabaseStatusAlert from '@/components/DatabaseStatusAlert.vue'
import MacroAssetSelect from '@/components/accordions/macro/media/MacroAssetSelect.vue'

type TwitchUserRole = 'streamer' | 'moderator' | 'vip' | 'normal'
type UserAsset = { asset: string; enabled: boolean }
type UserForm = { assets_enabled: boolean; notes: string; assets: UserAsset[] }
type TimeoutUnit = 'seconds' | 'minutes' | 'hours' | 'days'

function emptyForm(): UserForm {
  return { assets_enabled: false, notes: '', assets: [] }
}

/**
 * One dialog for everything about a user: Twitch profile, moderation,
 * greeting assets, money and history. Used by the dashboard user list
 * and the Users page.
 */
export default {
  name: 'UserDialog',
  components: { DatabaseStatusAlert, MacroAssetSelect },
  props: {
    modelValue: { type: Boolean, default: false },
    // Twitch user id, login or @login.
    user: { type: String, default: '' },
    // Already known data (e.g. from a list) shown while loading.
    preview: { type: Object as PropType<Record<string, any> | null>, default: null },
    // Role if the caller already knows it; otherwise looked up in the chatter list.
    knownRole: { type: String, default: '' },
  },
  emits: ['update:modelValue', 'changed', 'deleted'],

  data() {
    return {
      twitch: null as any,
      twitchLoading: false,
      twitchError: '',

      detail: null as any,
      dbLoading: false,
      dbError: '',
      form: emptyForm(),
      savedForm: JSON.stringify(emptyForm()),
      amounts: {} as Record<string, number>,
      assetToAdd: '',
      saving: false,
      confirmDelete: false,

      openPanels: ['money'] as string[],

      moderationReason: '',
      moderationAction: '' as '' | 'timeout' | 'ban' | 'unban',
      moderationError: '',
      moderationSuccess: '',
      timeoutValue: 10,
      timeoutUnit: 'minutes' as TimeoutUnit,
    }
  },

  computed: {
    ...mapState(useAppStore, ['getAssets', 'getCurrencies', 'getTwitchUserList', 'getUsersChanged', 'hasPostgresConnected']),

    lookup(): string {
      return String(this.user ?? '').trim().replace(/^@+/, '')
    },

    userId(): string {
      return String(this.twitch?.id ?? this.detail?.user?.id ?? this.preview?.id ?? (/^\d+$/.test(this.lookup) ? this.lookup : ''))
    },

    login(): string {
      return String(this.twitch?.login ?? this.detail?.user?.login ?? this.preview?.login ?? '').replace(/^@+/, '')
    },

    displayName(): string {
      return String(
        this.twitch?.display_name
        || this.detail?.user?.display_name
        || this.preview?.display_name
        || this.login
        || this.lookup
        || this.$t('dashboard.twitchUsers.user'),
      )
    },

    dbUser(): any {
      return this.detail?.user ?? null
    },

    balances(): any[] {
      if (this.detail?.balances) return this.detail.balances
      // Not in the database yet: everybody starts with the starting balance.
      return ((this.getCurrencies ?? []) as any[]).map(currency => ({
        currency_id: currency.id,
        key: currency.key,
        name: currency.name,
        balance: currency.starting_balance,
      }))
    },

    transactions(): any[] {
      return this.detail?.transactions ?? []
    },

    role(): TwitchUserRole | '' {
      if (this.knownRole) return this.knownRole as TwitchUserRole

      const list: any = this.getTwitchUserList ?? {}
      const id = this.userId
      const login = this.login.toLowerCase()
      const groups: Array<[TwitchUserRole, any[]]> = [
        ['streamer', list.streamer ?? []],
        ['moderator', list.moderator ?? []],
        ['vip', list.vips ?? []],
        ['normal', list.normal ?? []],
      ]

      for (const [role, users] of groups) {
        if ((users as any[]).some(user => (id && String(user?.id) === id) || (login && String(user?.login ?? '').toLowerCase() === login))) {
          return role
        }
      }

      return ''
    },

    assetNames(): string[] {
      const assets = (this.getAssets as any)?.assets ?? this.getAssets
      return assets && typeof assets === 'object' && !Array.isArray(assets) ? Object.keys(assets) : []
    },

    dirty(): boolean {
      return JSON.stringify(this.form) !== this.savedForm
    },

    subscriptionLabel(): string {
      const subscription = this.twitch?.subscription
      if (!subscription || typeof subscription !== 'object') return String(this.$t('dashboard.twitchUsers.notSubscribed'))
      const tier = String(subscription.tier ?? '').trim()
      if (!tier) return String(this.$t('dashboard.twitchUsers.subscribed'))
      return ({ '1000': 'Tier 1', '2000': 'Tier 2', '3000': 'Tier 3' } as Record<string, string>)[tier] ?? tier
    },

    subscriptionMonths(): number | null {
      const subscription = this.twitch?.subscription
      const months = Number(subscription?.months ?? subscription?.cumulative_months ?? subscription?.months_subscribed ?? this.twitch?.subscription_months)
      return Number.isFinite(months) && months >= 0 ? Math.floor(months) : null
    },

    timeoutUnits(): Array<{ title: string; value: TimeoutUnit }> {
      return (['seconds', 'minutes', 'hours', 'days'] as TimeoutUnit[]).map(value => ({
        title: String(this.$t(`dashboard.twitchUsers.moderation.units.${value}`)),
        value,
      }))
    },
  },

  watch: {
    modelValue(open: boolean) {
      if (open) this.reset()
    },
    hasPostgresConnected(connected: boolean) {
      if (connected && this.modelValue && !this.detail) void this.loadDatabase()
    },
    // Live updates from the backend (chat, rewards, macros, other admins, ...).
    getUsersChanged(event: { changed: string[]; deleted: string[]; reset: boolean }) {
      if (!this.modelValue || !this.userId) return

      if (event.reset) {
        void this.refreshDatabase()
        return
      }

      if (event.deleted.includes(this.userId)) {
        this.detail = null
        this.applyDetail(null)
        return
      }

      if (event.changed.includes(this.userId)) void this.refreshDatabase()
    },
    // Money systems added/renamed/removed change the balance list.
    getCurrencies() {
      if (this.modelValue && this.detail) void this.refreshDatabase()
    },
  },

  methods: {
    interactionText,

    reset() {
      this.twitch = null
      this.twitchError = ''
      this.detail = null
      this.dbError = ''
      this.form = emptyForm()
      this.savedForm = JSON.stringify(this.form)
      this.amounts = {}
      this.assetToAdd = ''
      this.openPanels = ['money']
      this.moderationReason = ''
      this.moderationAction = ''
      this.moderationError = ''
      this.moderationSuccess = ''
      this.timeoutValue = 10
      this.timeoutUnit = 'minutes'
      void this.loadAll()
    },

    async loadAll() {
      // Twitch first: it resolves a login to the id the database needs.
      await this.loadTwitch()
      await this.loadDatabase()
    },

    async loadTwitch() {
      if (!this.lookup) return

      this.twitchLoading = true
      this.twitchError = ''
      try {
        const result: any = await backendRequest('twitch_user_info', { user: this.lookup }, 15_000)
        const details = result?.user ?? result?.data ?? result
        if (!details || typeof details !== 'object' || (!details.id && !details.login)) {
          throw new Error(String(this.$t('dashboard.twitchUsers.userNotFound', { user: this.lookup })))
        }
        this.twitch = details
      } catch (error: any) {
        this.twitchError = String(error?.message ?? this.$t('dashboard.twitchUsers.lookupFailed'))
      } finally {
        this.twitchLoading = false
      }
    },

    applyDetail(detail: any) {
      this.detail = detail
      this.form = {
        assets_enabled: Boolean(detail?.user?.assets_enabled),
        notes: String(detail?.user?.notes ?? ''),
        assets: (detail?.assets ?? []).map((entry: any) => ({ asset: entry.asset, enabled: entry.enabled !== false })),
      }
      this.savedForm = JSON.stringify(this.form)
    },

    async loadDatabase() {
      if (!this.userId || !this.hasPostgresConnected) return

      this.dbLoading = true
      this.dbError = ''
      try {
        this.applyDetail(await backendRequest('users_get', { id: this.userId }))
      } catch (error: any) {
        const message = error?.message ?? String(error)
        // Never chatted: fine, the user is created on the first save.
        if (message !== 'user not found') this.dbError = message
        this.detail = null
      } finally {
        this.dbLoading = false
      }
    },

    /**
     * Background refresh without spinner. Unsaved asset/notes edits are kept;
     * only stored data (balances, history, stats) is replaced.
     */
    async refreshDatabase() {
      if (!this.userId || !this.hasPostgresConnected || this.saving) return

      try {
        const detail = await backendRequest('users_get', { id: this.userId })
        if (this.dirty) {
          this.detail = detail
        } else {
          this.applyDetail(detail)
        }
      } catch (error: any) {
        // Gone after a restore/delete; other errors (temporarily unavailable) keep what we show.
        if (error?.message === 'user not found' && !this.dirty) this.applyDetail(null)
      }
    },

    /** Adds the user to the database if needed (first edit of someone that never chatted). */
    async ensureInDatabase() {
      if (this.detail) return
      const detail = await backendRequest('users_get', {
        id: this.userId,
        create: true,
        login: this.login,
        display_name: this.displayName,
      })
      // Keep the edits made so far; only take over the stored data.
      this.detail = detail
    },

    addAsset(name: string) {
      const asset = String(name ?? '').trim()
      if (asset && !this.form.assets.some(entry => entry.asset === asset)) {
        this.form.assets.push({ asset, enabled: true })
      }
      this.assetToAdd = asset
      this.$nextTick(() => { this.assetToAdd = '' })
    },

    moveAsset(index: number, direction: number) {
      const target = index + direction
      if (target < 0 || target >= this.form.assets.length) return
      const [entry] = this.form.assets.splice(index, 1)
      this.form.assets.splice(target, 0, entry)
    },

    async save() {
      this.saving = true
      this.dbError = ''
      try {
        await this.ensureInDatabase()
        this.applyDetail(await backendRequest('users_update', { id: this.userId, ...this.form }))
        this.$emit('changed')
      } catch (error: any) {
        this.dbError = error?.message ?? String(error)
      } finally {
        this.saving = false
      }
    },

    async changeBalance(currency: string, method: 'add' | 'remove' | 'set') {
      const amount = Number(this.amounts[currency] ?? 0)
      if (!Number.isFinite(amount) || amount < 0 || !this.userId) return

      this.saving = true
      this.dbError = ''
      try {
        await this.ensureInDatabase()
        const detail = await backendRequest('users_balance', { id: this.userId, currency, method, amount })
        // Balance changes apply immediately; keep unsaved asset edits.
        this.detail = { ...detail, user: detail.user }
        this.amounts[currency] = 0
        this.$emit('changed')
      } catch (error: any) {
        this.dbError = error?.message ?? String(error)
      } finally {
        this.saving = false
      }
    },

    async deleteUser() {
      this.saving = true
      try {
        await backendRequest('users_delete', { id: this.userId })
        this.confirmDelete = false
        this.$emit('deleted')
        this.close()
      } catch (error: any) {
        this.dbError = error?.message ?? String(error)
      } finally {
        this.saving = false
      }
    },

    async runModerationAction(action: 'timeout' | 'ban' | 'unban') {
      if (this.moderationAction || !this.login || this.role === 'streamer') return

      this.moderationError = ''
      this.moderationSuccess = ''

      const params: Record<string, any> = { user: this.login }
      const reason = String(this.moderationReason ?? '').trim()
      let method = 'twitch_unban'

      if (action === 'timeout') {
        const multipliers: Record<TimeoutUnit, number> = { seconds: 1, minutes: 60, hours: 3600, days: 86400 }
        const duration = Math.floor(Number(this.timeoutValue) * multipliers[this.timeoutUnit])
        if (!Number.isFinite(duration) || duration < 1 || duration > 14 * 86400) {
          this.moderationError = String(this.$t('dashboard.twitchUsers.moderation.invalidDuration'))
          return
        }
        method = 'twitch_timeout'
        params.duration = duration
        if (reason) params.reason = reason
      } else if (action === 'ban') {
        method = 'twitch_ban'
        if (reason) params.reason = reason
      }

      this.moderationAction = action
      try {
        await backendRequest(method, params, 15_000)
        this.moderationSuccess = String(this.$t(`dashboard.twitchUsers.moderation.success.${action}`, { user: this.login }))
      } catch (error: any) {
        this.moderationError = String(error?.message ?? this.$t('dashboard.twitchUsers.moderation.failed'))
      } finally {
        this.moderationAction = ''
      }
    },

    roleIcon(role: string) {
      return ({
        streamer: 'mdi-broadcast',
        moderator: 'mdi-shield-account-outline',
        vip: 'mdi-diamond-stone',
        normal: 'mdi-account-outline',
      } as Record<string, string>)[role] ?? 'mdi-account-outline'
    },

    close() {
      this.$emit('update:modelValue', false)
    },

    currencyName(key: string) {
      return ((this.getCurrencies ?? []) as any[]).find(currency => currency.key === key)?.name ?? key
    },

    formatNumber(value: any) {
      return Number(value ?? 0).toLocaleString(this.$i18n.locale)
    },

    formatDate(value: any) {
      if (!value) return '—'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return String(value)
      return date.toLocaleString(this.$i18n.locale, { dateStyle: 'medium', timeStyle: 'short' })
    },
  },
}
</script>

<style scoped>
.user-dialog__profile {
  display: flex;
  align-items: flex-start;
  gap: 18px;
}

.user-dialog__avatar {
  flex: 0 0 auto;
  background: rgba(var(--v-theme-on-surface), .06);
}

.user-dialog__label {
  margin-bottom: 2px;
  font-size: .72rem;
  color: rgba(var(--v-theme-on-surface), .62);
}

.user-dialog__description {
  white-space: pre-wrap;
}

@media (min-width: 960px) {
  .user-dialog__left {
    border-right: 1px solid rgba(var(--v-theme-on-surface), .12);
  }
}

.min-width-0 {
  min-width: 0;
}
</style>
