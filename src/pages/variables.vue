<template>
  <v-card color="transparent">
    <v-card-title class="d-flex align-center justify-space-between">
      <div class="d-flex align-center ga-2 min-width-0">
        <v-icon icon="mdi-variable" />
        <div class="min-width-0">
          <div class="text-truncate">{{ $t('variables.title') }}</div>
        </div>
      </div>
    </v-card-title>

    <v-card-text>
      <v-text-field
        v-model="searchQuery"
        :label="$t('variables.search')"
        prepend-inner-icon="mdi-magnify"
        clearable
        variant="outlined"
        density="comfortable"
        hide-details
        class="mb-4"
      />

      <v-alert
        v-if="errorMessage"
        type="error"
        variant="tonal"
        density="compact"
        class="mb-4"
        closable
        :text="errorMessage"
        @click:close="errorMessage = ''"
      />

      <section>
        <div class="d-flex align-center ga-2 mb-1">
          <v-icon icon="mdi-content-save" />
          <div class="text-subtitle-1">{{ $t('variables.persistentTitle') }}</div>
          <v-chip size="x-small" variant="tonal">
            {{ filteredPersistentVariables.length }}
          </v-chip>
        </div>

        <div class="text-caption text-medium-emphasis mb-3">
          {{ $t('variables.persistentDescription') }}
        </div>

        <v-alert
          v-if="filteredPersistentVariables.length === 0"
          type="info"
          color="grey-darken-3"
          :text="$t('variables.emptyPersistent')"
        />

        <v-list
          v-else
          density="compact"
          bg-color="transparent"
          class="variables-list"
        >
          <v-list-item
            v-for="variable in filteredPersistentVariables"
            :key="variable.key"
          >
            <template #prepend>
              <v-icon icon="mdi-variable" />
            </template>

            <v-list-item-title>{{ variable.key }} <McpMarker kind="variable" :name="variable.key" /></v-list-item-title>

            <template #append>
              <div class="variables-list__actions">
                <v-text-field
                  :model-value="draftValues[variable.key] ?? valueToInput(variable.value)"
                  density="compact"
                  variant="outlined"
                  hide-details
                  class="variables-list__input"
                  @update:model-value="draftValues[variable.key] = String($event ?? '')"
                  @keyup.enter="saveVariable(variable)"
                />

                <v-btn
                  icon="mdi-content-save"
                  size="small"
                  variant="text"
                  color="primary"
                  :aria-label="$t('variables.save')"
                  :loading="pendingKeys.includes(variable.key)"
                  @click.stop="saveVariable(variable)"
                />

                <v-btn
                  icon="mdi-delete"
                  size="small"
                  variant="text"
                  color="red"
                  :aria-label="$t('variables.delete')"
                  :disabled="pendingKeys.includes(variable.key)"
                  @click.stop="deleteVariable(variable)"
                />
              </div>
            </template>
          </v-list-item>
        </v-list>
      </section>

      <v-divider class="my-5" />

      <section>
        <div class="d-flex align-center ga-2 mb-1">
          <v-icon icon="mdi-memory" />
          <div class="text-subtitle-1">{{ $t('variables.runtimeTitle') }}</div>
          <v-chip size="x-small" variant="tonal">
            {{ filteredRuntimeVariables.length }}
          </v-chip>
        </div>

        <div class="text-caption text-medium-emphasis mb-3">
          {{ $t('variables.runtimeDescription') }}
        </div>

        <v-alert
          v-if="filteredRuntimeVariables.length === 0"
          type="info"
          color="grey-darken-3"
          :text="$t('variables.emptyRuntime')"
        />

        <v-list
          v-else
          density="compact"
          bg-color="transparent"
          class="variables-list"
        >
          <v-list-item
            v-for="variable in filteredRuntimeVariables"
            :key="variable.key"
          >
            <template #prepend>
              <v-icon icon="mdi-variable" />
            </template>

            <v-list-item-title>{{ variable.key }} <McpMarker kind="variable" :name="variable.key" /></v-list-item-title>

            <template #append>
              <div class="variables-list__actions">
                <v-text-field
                  :model-value="draftValues[variable.key] ?? valueToInput(variable.value)"
                  density="compact"
                  variant="outlined"
                  hide-details
                  class="variables-list__input"
                  @update:model-value="draftValues[variable.key] = String($event ?? '')"
                  @keyup.enter="saveVariable(variable)"
                />

                <v-btn
                  icon="mdi-content-save"
                  size="small"
                  variant="text"
                  color="primary"
                  :aria-label="$t('variables.save')"
                  :loading="pendingKeys.includes(variable.key)"
                  @click.stop="saveVariable(variable)"
                />

                <v-btn
                  icon="mdi-delete"
                  size="small"
                  variant="text"
                  color="red"
                  :aria-label="$t('variables.delete')"
                  :disabled="pendingKeys.includes(variable.key)"
                  @click.stop="deleteVariable(variable)"
                />
              </div>
            </template>
          </v-list-item>
        </v-list>
      </section>
    </v-card-text>
  </v-card>
</template>

<script lang="ts">
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'
import { getWebsocketClient } from '@/plugins/websocketInstance'

type VariableItem = {
  key: string
  value: any
}

export default {
  name: 'Variables',

  data() {
    return {
      searchQuery: '',
      /** Unsaved input by variable; without a draft the field follows the live value. */
      draftValues: {} as Record<string, string>,
      pendingKeys: [] as string[],
      errorMessage: '',
    }
  },

  computed: {
    ...mapState(useAppStore, ['getVariables']),

    variablePayload(): any {
      return this.getVariables ?? {}
    },

    variableValues(): Record<string, any> {
      if (
        this.variablePayload &&
        typeof this.variablePayload === 'object' &&
        this.variablePayload.values &&
        typeof this.variablePayload.values === 'object'
      ) {
        return this.variablePayload.values
      }

      return this.variablePayload
    },

    persistentKeys(): Set<string> {
      const keys = Array.isArray(this.variablePayload?.persistent_keys)
        ? this.variablePayload.persistent_keys
        : []

      return new Set(keys.map((key: any) => String(key)))
    },

    variableList(): VariableItem[] {
      return Object.entries(this.variableValues)
        .map(([key, value]) => ({ key, value }))
        .sort((a, b) => a.key.localeCompare(b.key))
    },

    persistentVariables(): VariableItem[] {
      return this.variableList.filter(variable => this.persistentKeys.has(variable.key))
    },

    runtimeVariables(): VariableItem[] {
      return this.variableList.filter(variable => !this.persistentKeys.has(variable.key))
    },

    filteredPersistentVariables(): VariableItem[] {
      return this.filterVariables(this.persistentVariables)
    },

    filteredRuntimeVariables(): VariableItem[] {
      return this.filterVariables(this.runtimeVariables)
    },
  },

  methods: {
    filterVariables(variables: VariableItem[]): VariableItem[] {
      const query = String(this.searchQuery ?? '').trim().toLowerCase()
      if (!query) return variables

      return variables.filter(variable =>
        variable.key.toLowerCase().includes(query) ||
        this.valueToInput(variable.value).toLowerCase().includes(query)
      )
    },

    /** Sends a change to the bot; `false` when it failed, the reason is shown to the user. */
    async sendChange(method: string, key: string, params: Record<string, unknown>): Promise<boolean> {
      this.errorMessage = ''
      this.pendingKeys.push(key)
      try {
        const client = getWebsocketClient()
        if (!client || !useAppStore().isWebsocketConnected) throw new Error(String(this.$t('variables.notConnected')))
        const response = await client.request(method, { key, ...params })
        if (response?.params?.error) throw response.params
        return true
      } catch (error: any) {
        const reason = error?.error?.message ?? error?.error ?? error?.message ?? error
        this.errorMessage = String(this.$t('variables.changeFailed', { key, reason: String(reason) }))
        return false
      } finally {
        this.pendingKeys = this.pendingKeys.filter(pending => pending !== key)
      }
    },

    async saveVariable(variable: VariableItem) {
      const { key } = variable
      const draft = this.draftValues[key]
      // Without a draft there is nothing to save.
      if (draft === undefined || this.pendingKeys.includes(key)) return

      const value = this.inputToValue(draft, variable.value)
      const persistent = this.persistentKeys.has(key)
      if (!await this.sendChange('variables_set', key, { value, to_file: persistent })) return

      // The reply can arrive before the update: show the new value right away.
      useAppStore().setVariables({
        values: { ...this.variableValues, [key]: value },
        persistent_keys: [...this.persistentKeys],
      })
      // Keep what was typed while the request was running.
      if (this.draftValues[key] === draft) delete this.draftValues[key]
    },

    async deleteVariable(variable: VariableItem) {
      const { key } = variable
      if (this.pendingKeys.includes(key)) return
      if (!await this.sendChange('variables_delete', key, { from_file: this.persistentKeys.has(key) })) return

      const values = { ...this.variableValues }
      delete values[key]
      useAppStore().setVariables({
        values,
        persistent_keys: [...this.persistentKeys].filter(other => other !== key),
      })
      delete this.draftValues[key]
    },

    valueToInput(value: any): string {
      if (typeof value === 'string') return value
      return JSON.stringify(value, null, 2)
    },

    /** Text stays text (`"007"` must not become a number); any other value is read as JSON. */
    inputToValue(input: string, current: unknown): any {
      if (typeof current === 'string') return input

      try {
        // The bot ignores `null`, so it is kept as text.
        return JSON.parse(input) ?? input
      } catch {
        return input
      }
    },
  },
}
</script>

<style scoped>
.variables-list {
  max-height: min(42vh, 520px);
  overflow-y: auto;
}

.variables-list__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: min(520px, 60vw);
}

.variables-list__input {
  min-width: 280px;
}

.min-width-0 {
  min-width: 0;
}
</style>
