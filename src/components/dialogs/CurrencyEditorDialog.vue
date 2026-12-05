<template>
  <v-dialog
    :model-value="modelValue"
    max-width="760"
    scrollable
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card color="grey-darken-4">
      <v-toolbar flat density="comfortable">
        <v-toolbar-title class="d-flex align-center">
          <v-icon icon="mdi-cash-multiple" class="mr-2" />
          {{ form.id ? $t('database.money.edit') : $t('database.money.create') }}
        </v-toolbar-title>
        <v-btn icon="mdi-close" variant="text" @click="$emit('update:modelValue', false)" />
      </v-toolbar>

      <v-card-text>
        <v-alert
          v-if="errorMessage"
          type="error"
          variant="tonal"
          class="mb-4"
          closable
          :text="errorMessage"
          @click:close="errorMessage = ''"
        />

        <v-expansion-panels v-model="openPanels" multiple variant="accordion">
          <v-expansion-panel value="general" bg-color="grey-darken-3">
            <v-expansion-panel-title>
              <div class="d-flex flex-wrap align-center ga-2">
                <v-icon icon="mdi-tune-variant" />
                {{ $t('database.money.sections.general') }}
                <v-chip v-if="form.command" size="x-small" variant="tonal">!{{ form.command }}</v-chip>
                <v-chip size="x-small" :color="form.enabled ? 'success' : 'grey'" variant="tonal">
                  {{ form.enabled ? $t('database.money.enabled') : $t('integrations.ui.status.disabled') }}
                </v-chip>
              </div>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <v-row density="comfortable">
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="form.name"
                    :label="$t('database.money.fields.name')"
                    variant="outlined"
                    density="compact"
                    hide-details="auto"
                    @update:model-value="suggestKey"
                  />
                </v-col>
                <v-col cols="12" sm="6" md="3">
                  <v-text-field
                    v-model="form.key"
                    :label="$t('database.money.fields.key')"
                    :hint="$t('database.money.fields.keyHint')"
                    persistent-hint
                    variant="outlined"
                    density="compact"
                    @update:model-value="keyTouched = true"
                  />
                </v-col>
                <v-col cols="12" sm="6" md="3">
                  <v-text-field
                    v-model="form.command"
                    :label="$t('database.money.fields.command')"
                    :hint="$t('database.money.fields.commandHint')"
                    persistent-hint
                    prefix="!"
                    variant="outlined"
                    density="compact"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-number-input
                    v-model="form.starting_balance"
                    :label="$t('database.money.fields.startingBalance')"
                    :min="0"
                    variant="outlined"
                    density="compact"
                    hide-details
                    control-variant="hidden"
                  />
                </v-col>
                <v-col cols="12" md="6" />
                <v-col cols="12" md="6">
                  <v-switch v-model="form.enabled" :label="$t('database.money.enabled')" color="primary" density="compact" hide-details inset />
                </v-col>
                <v-col cols="12" md="6">
                  <v-switch v-model="form.allow_transfer" :label="$t('database.money.fields.allowTransfer')" color="primary" density="compact" hide-details inset />
                </v-col>
              </v-row>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel value="chat" bg-color="grey-darken-3">
            <v-expansion-panel-title>
              <div class="d-flex flex-wrap align-center ga-2">
                <v-icon icon="mdi-message-outline" />
                {{ $t('database.money.sections.chat') }}
                <v-chip size="x-small" :color="form.per_message > 0 ? 'primary' : 'grey'" variant="tonal">
                  {{ form.per_message > 0
                    ? $t('database.money.rules.message', { amount: form.per_message, seconds: form.message_cooldown_seconds })
                    : $t('database.money.off') }}
                </v-chip>
              </div>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <v-row density="comfortable">
                <v-col cols="12" md="4">
                  <v-number-input
                    v-model="form.per_message"
                    :label="$t('database.money.fields.perMessage')"
                    :min="0"
                    variant="outlined"
                    density="compact"
                    hide-details
                    control-variant="hidden"
                  />
                </v-col>
                <v-col cols="12" md="4">
                  <v-number-input
                    v-model="form.message_cooldown_seconds"
                    :label="$t('database.money.fields.messageCooldown')"
                    :min="0"
                    suffix="s"
                    variant="outlined"
                    density="compact"
                    hide-details
                    control-variant="hidden"
                  />
                </v-col>
                <v-col cols="12" md="4">
                  <v-switch
                    v-model="form.message_rewards_offline"
                    :label="$t('database.money.fields.messageOffline')"
                    color="primary"
                    density="compact"
                    hide-details
                    inset
                  />
                </v-col>
              </v-row>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel value="watch" bg-color="grey-darken-3">
            <v-expansion-panel-title>
              <div class="d-flex flex-wrap align-center ga-2">
                <v-icon icon="mdi-eye-outline" />
                {{ $t('database.money.sections.watch') }}
                <v-chip size="x-small" :color="form.per_watch_interval > 0 ? 'primary' : 'grey'" variant="tonal">
                  {{ form.per_watch_interval > 0
                    ? $t('database.money.rules.watch', { amount: form.per_watch_interval, minutes: form.watch_interval_minutes })
                    : $t('database.money.off') }}
                </v-chip>
              </div>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <v-row density="comfortable">
                <v-col cols="12" md="6">
                  <v-number-input
                    v-model="form.per_watch_interval"
                    :label="$t('database.money.fields.perWatchInterval')"
                    :min="0"
                    variant="outlined"
                    density="compact"
                    hide-details
                    control-variant="hidden"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-number-input
                    v-model="form.watch_interval_minutes"
                    :label="$t('database.money.fields.watchInterval')"
                    :min="1"
                    suffix="min"
                    variant="outlined"
                    density="compact"
                    hide-details
                    control-variant="hidden"
                  />
                </v-col>
              </v-row>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel value="events" bg-color="grey-darken-3">
            <v-expansion-panel-title>
              <div class="d-flex flex-wrap align-center ga-2">
                <v-icon icon="mdi-twitch" />
                {{ $t('database.money.sections.events') }}
                <v-chip size="x-small" :color="activeRewardCount > 0 ? 'primary' : 'grey'" variant="tonal">
                  {{ activeRewardCount > 0
                    ? $t('database.money.activeRewards', { count: activeRewardCount })
                    : $t('database.money.off') }}
                </v-chip>
              </div>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <v-row density="comfortable">
                <v-col v-for="field in rewardFields" :key="field" cols="12" sm="6" md="4">
                  <v-number-input
                    v-model="form.rewards[field]"
                    :label="$t(`database.money.fields.rewards.${field}`)"
                    :min="0"
                    variant="outlined"
                    density="compact"
                    hide-details
                    control-variant="hidden"
                  />
                </v-col>
              </v-row>
              <div class="text-caption text-medium-emphasis mt-2">{{ $t('database.money.rewardsHint') }}</div>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('update:modelValue', false)">{{ $t('common.cancel') }}</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="mdi-content-save-outline" :loading="saving" @click="save">
          {{ $t('common.save') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import { backendRequest } from '@/plugins/backendRequest'

const REWARD_FIELDS = ['follow', 'sub', 'gift_sub', 'bits_per_100', 'raid', 'raid_per_viewer'] as const

function emptyForm() {
  return {
    id: null as number | null,
    key: '',
    name: '',
    command: '',
    enabled: true,
    allow_transfer: true,
    starting_balance: 0,
    per_message: 0,
    message_cooldown_seconds: 60,
    message_rewards_offline: false,
    per_watch_interval: 0,
    watch_interval_minutes: 10,
    rewards: Object.fromEntries(REWARD_FIELDS.map(field => [field, 0])) as Record<string, number>,
  }
}

export default {
  name: 'CurrencyEditorDialog',
  props: {
    modelValue: { type: Boolean, default: false },
    currency: { type: Object, default: null },
  },
  emits: ['update:modelValue', 'saved'],

  data() {
    return {
      form: emptyForm(),
      keyTouched: false,
      openPanels: ['general'] as string[],
      saving: false,
      errorMessage: '',
      rewardFields: REWARD_FIELDS,
    }
  },

  computed: {
    activeRewardCount(): number {
      return Object.values(this.form.rewards ?? {}).filter(value => Number(value) > 0).length
    },
  },

  watch: {
    modelValue(open: boolean) {
      if (!open) return
      this.openPanels = ['general']

      const base = emptyForm()
      const currency: any = this.currency
      this.form = currency
        ? {
            ...base,
            ...currency,
            command: currency.command ?? '',
            rewards: { ...base.rewards, ...(currency.rewards ?? {}) },
          }
        : base
      this.keyTouched = Boolean(currency)
      this.errorMessage = ''
    },
  },

  methods: {
    suggestKey(name: string) {
      if (this.keyTouched) return
      this.form.key = String(name ?? '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 32)
    },

    async save() {
      this.saving = true
      this.errorMessage = ''
      try {
        const result = await backendRequest('currencies_save', { currency: { ...this.form, id: this.form.id ?? undefined } })
        this.$emit('saved', result?.currency)
        this.$emit('update:modelValue', false)
      } catch (error: any) {
        this.errorMessage = error?.message ?? String(error)
      } finally {
        this.saving = false
      }
    },
  },
}
</script>
