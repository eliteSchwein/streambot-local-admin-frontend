<template>
  <v-card class="overflow-auto mx-auto" max-height="100%" elevation="0" color="transparent" max-width="100%">
    <v-card-title class="d-flex flex-wrap align-center justify-space-between ga-2 px-3 pt-3">
      <div class="d-flex align-center ga-2">
        <v-icon icon="mdi-cash-multiple" />
        <span>{{ $t('database.money.title') }}</span>
      </div>

      <v-btn
        prepend-icon="mdi-plus"
        color="primary"
        variant="tonal"
        :disabled="!hasPostgresConnected"
        @click="openEditor(null)"
      >
        {{ $t('database.money.create') }}
      </v-btn>
    </v-card-title>

    <v-card-text>
      <DatabaseStatusAlert />

      <template v-if="hasPostgresConnected">
        <div class="text-body-2 text-medium-emphasis mb-4">
          {{ $t('database.money.description') }}
        </div>

        <v-alert
          v-if="errorMessage"
          type="error"
          variant="tonal"
          class="mb-4"
          closable
          :text="errorMessage"
          @click:close="errorMessage = ''"
        />

        <v-alert
          v-if="getCurrencies.length === 0"
          type="info"
          color="grey-darken-3"
          :text="$t('database.money.empty')"
        />

        <v-row v-else density="comfortable">
          <v-col v-for="currency in getCurrencies" :key="currency.id" cols="12" lg="6">
            <v-card color="grey-darken-4" elevation="0" class="h-100">
              <v-card-title class="d-flex align-center justify-space-between">
                <div class="d-flex align-center ga-2 min-width-0">
                  <span class="text-truncate">{{ currency.name }}</span>
                  <v-chip size="x-small" variant="tonal">{{ currency.key }}</v-chip>
                  <McpMarker kind="money" :file="String(currency.id)" :name="currency.key" />
                </div>
                <v-chip size="x-small" :color="currency.enabled ? 'success' : 'grey'" variant="tonal">
                  {{ currency.enabled ? $t('database.money.enabled') : $t('integrations.ui.status.disabled') }}
                </v-chip>
              </v-card-title>

              <v-card-text>
                <div class="d-flex flex-wrap ga-1 mb-3">
                  <v-chip v-if="currency.command" size="small" prepend-icon="mdi-console-line" variant="tonal">
                    !{{ currency.command }}
                  </v-chip>
                  <v-chip v-for="rule in describeRules(currency)" :key="rule" size="small" variant="outlined">
                    {{ rule }}
                  </v-chip>
                </div>

                <div class="text-subtitle-2 mb-1">{{ $t('database.money.leaderboard') }}</div>
                <v-progress-linear v-if="loadingTop[currency.key] && !top[currency.key]" indeterminate color="primary" />
                <div v-else-if="!(top[currency.key] ?? []).length" class="text-body-2 text-medium-emphasis">
                  {{ $t('database.money.noBalances') }}
                </div>
                <v-table v-else density="compact" class="bg-transparent">
                  <tbody>
                    <tr v-for="(entry, index) in top[currency.key]" :key="entry.id">
                      <td style="width: 32px">{{ index + 1 }}.</td>
                      <td>{{ entry.display_name || entry.login || entry.id }}</td>
                      <td class="text-right">{{ formatNumber(entry.balance) }}</td>
                    </tr>
                  </tbody>
                </v-table>
              </v-card-text>

              <v-card-actions>
                <v-spacer />
                <v-btn variant="text" prepend-icon="mdi-pencil-outline" @click="openEditor(currency)">
                  {{ $t('database.money.edit') }}
                </v-btn>
                <v-btn variant="text" color="error" prepend-icon="mdi-delete-outline" @click="deleteTarget = currency">
                  {{ $t('database.money.delete') }}
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>
      </template>
    </v-card-text>

    <CurrencyEditorDialog v-model="editorOpen" :currency="editing" @saved="onSaved" />

    <v-dialog :model-value="Boolean(deleteTarget)" max-width="460" @update:model-value="deleteTarget = null">
      <v-card color="grey-darken-4">
        <v-card-title>{{ $t('database.money.delete') }}</v-card-title>
        <v-card-text>{{ $t('database.money.deleteConfirm', { name: deleteTarget?.name }) }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteTarget = null">{{ $t('common.cancel') }}</v-btn>
          <v-btn color="error" variant="flat" :loading="deleting" @click="deleteCurrency">{{ $t('database.money.delete') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script lang="ts">
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'
import { backendRequest } from '@/plugins/backendRequest'
import CurrencyEditorDialog from '@/components/dialogs/CurrencyEditorDialog.vue'
import DatabaseStatusAlert from '@/components/DatabaseStatusAlert.vue'

export default {
  name: 'Money',
  components: { CurrencyEditorDialog, DatabaseStatusAlert },

  data() {
    return {
      editorOpen: false,
      editing: null as any,
      deleteTarget: null as any,
      deleting: false,
      errorMessage: '',
      top: {} as Record<string, any[]>,
      loadingTop: {} as Record<string, boolean>,
      liveReloadTimer: null as ReturnType<typeof setTimeout> | null,
      lastLiveReload: 0,
    }
  },

  computed: {
    ...mapState(useAppStore, ['getCurrencies', 'getUsersChanged', 'hasPostgresConnected']),
  },

  watch: {
    getUsersChanged() {
      this.scheduleLiveReload()
    },
    hasPostgresConnected(connected: boolean) {
      if (connected) this.scheduleLiveReload()
    },
    getCurrencies: {
      immediate: true,
      handler(currencies: any[]) {
        for (const currency of currencies ?? []) {
          if (!(currency.key in this.top)) void this.loadTop(currency.key)
        }
      },
    },
  },

  beforeUnmount() {
    if (this.liveReloadTimer) clearTimeout(this.liveReloadTimer)
  },

  methods: {
    // Balances change constantly while live - refresh the leaderboards at most every 5s.
    scheduleLiveReload() {
      if (this.liveReloadTimer) return
      const wait = Math.max(0, 5_000 - (Date.now() - this.lastLiveReload))
      this.liveReloadTimer = setTimeout(() => {
        this.liveReloadTimer = null
        this.lastLiveReload = Date.now()
        for (const currency of (this.getCurrencies ?? []) as any[]) void this.loadTop(currency.key)
      }, wait)
    },

    openEditor(currency: any) {
      this.editing = currency
      this.editorOpen = true
    },

    onSaved(currency: any) {
      if (currency?.key) void this.loadTop(currency.key)
    },

    async loadTop(key: string) {
      if (!this.hasPostgresConnected) return
      this.loadingTop[key] = true
      try {
        const result = await backendRequest('currencies_top', { currency: key, limit: 10 })
        this.top[key] = result?.top ?? []
      } catch (error: any) {
        this.errorMessage = error?.message ?? String(error)
      } finally {
        this.loadingTop[key] = false
      }
    },

    async deleteCurrency() {
      if (!this.deleteTarget) return
      this.deleting = true
      try {
        await backendRequest('currencies_delete', { id: this.deleteTarget.id })
        delete this.top[this.deleteTarget.key]
        this.deleteTarget = null
      } catch (error: any) {
        this.errorMessage = error?.message ?? String(error)
      } finally {
        this.deleting = false
      }
    },

    describeRules(currency: any): string[] {
      const rules: string[] = []
      const t = (key: string, values: Record<string, any> = {}) => String(this.$t(`database.money.rules.${key}`, values))

      if (currency.starting_balance > 0) rules.push(t('start', { amount: currency.starting_balance }))
      if (currency.per_message > 0) rules.push(t('message', { amount: currency.per_message, seconds: currency.message_cooldown_seconds }))
      if (currency.per_watch_interval > 0) rules.push(t('watch', { amount: currency.per_watch_interval, minutes: currency.watch_interval_minutes }))

      for (const [key, amount] of Object.entries(currency.rewards ?? {})) {
        if (Number(amount) > 0) rules.push(t(`events.${key}`, { amount }))
      }

      if (!currency.allow_transfer) rules.push(t('noTransfer'))
      return rules
    },

    formatNumber(value: any) {
      return Number(value ?? 0).toLocaleString(this.$i18n.locale)
    },
  },
}
</script>
