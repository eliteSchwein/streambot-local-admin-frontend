<template>
  <v-card class="overflow-auto mx-auto" max-height="100%" elevation="0" color="transparent" max-width="100%">
    <v-card-title class="d-flex align-center justify-space-between px-3 pt-3">
      <div class="d-flex align-center ga-2 min-width-0">
        <v-icon icon="mdi-console-line" />
        <div class="min-width-0">
          <div class="text-truncate">{{ $t('commands.title') || 'Commands' }}</div>
        </div>
      </div>

      <div class="d-flex align-center ga-2">
        <v-btn prepend-icon="mdi-plus" color="primary" variant="tonal" :disabled="reloadInProgress" @click="openCreateDialog">
          {{ $t('commands.create') }}
        </v-btn>
      </div>
    </v-card-title>

    <v-card-text>
      <v-row density="compact" class="mb-3">
        <v-col cols="12" md="6">
          <StorageCard ref="storageCard" :hideCommandUsed="false"/>
        </v-col>

        <v-col cols="12" md="6">
          <UploadCard
            ref="uploadCard"
            :label="$t('commands.upload') || 'Upload command'"
            :drop-label="$t('file.dropFiles') || 'Drop files here'"
            icon="mdi-upload"
            accept=".yaml,.yml,.json"
            :loading="uploading"
            :disabled="reloadInProgress"
            @upload="uploadFiles"
          />
        </v-col>
      </v-row>

      <v-text-field
        v-model="searchQuery"
        :label="$t('commands.search') || 'Search commands'"
        prepend-inner-icon="mdi-magnify"
        clearable
        variant="outlined"
        density="comfortable"
        hide-details
        class="mb-3"
        :disabled="reloadInProgress"
      />

      <v-alert v-if="errorMessage" type="error" color="red-darken-3" class="mb-4" :text="errorMessage" />
      <v-alert v-if="filteredCommands.length === 0" type="info" color="grey-darken-3" :text="$t('commands.none') || 'No commands found'" />

      <div v-else class="command-list">
        <div
          v-for="item in filteredCommands"
          :key="item.name"
          class="command-row"
        >
          <div class="command-row__content">
            <div class="command-row__name text-truncate" :title="`!${item.name}`">
              !{{ item.name }}
            </div>
            <McpMarker kind="commands" :file="item.file" :name="item.name" />

            <v-chip
              v-for="cost in commandCosts(item.command)"
              :key="cost.currency"
              size="x-small"
              variant="tonal"
              color="amber"
              prepend-icon="mdi-cash"
              class="command-row__chip"
            >
              {{ cost.amount }} {{ currencyName(cost.currency) }}
            </v-chip>

            <v-chip
              v-if="item.command?.single_use === 'user' || item.command?.singleUse === 'user'"
              size="x-small"
              variant="tonal"
              class="command-row__chip"
            >
              {{ $t('commands.singleUseUser') }}
            </v-chip>

            <v-chip
              v-else-if="item.command?.single_use === 'global' || item.command?.singleUse === 'global'"
              size="x-small"
              variant="tonal"
              class="command-row__chip"
            >
              {{ $t('commands.singleUseGlobal') }}
            </v-chip>

            <v-chip
              v-if="item.command?.user_list_mode === 'blacklist' || item.command?.userListMode === 'blacklist'"
              size="x-small"
              variant="tonal"
              class="command-row__chip"
            >
              {{ $t('commands.blacklist') }}
            </v-chip>

            <v-chip
              v-else-if="item.command?.user_list_mode === 'whitelist' || item.command?.userListMode === 'whitelist'"
              size="x-small"
              variant="tonal"
              class="command-row__chip"
            >
              {{ $t('commands.whitelist') }}
            </v-chip>

            <v-chip
              v-if="commandAliasCount(item) > 0"
              size="x-small"
              variant="tonal"
              class="command-row__chip"
            >
              {{ commandAliasCount(item) }} {{ $t('commands.aliases') }}
            </v-chip>

            <v-chip
              v-if="commandParamCount(item) > 0"
              size="x-small"
              variant="tonal"
              class="command-row__chip"
            >
              {{ $t('commands.parameters', { count: commandParamCount(item) }) }}
            </v-chip>

            <v-chip
              v-if="item.command?.requiresBroadcaster"
              size="x-small"
              color="purple"
              variant="tonal"
              class="command-row__chip"
            >
              Broadcaster
            </v-chip>

            <v-chip
              v-else-if="item.command?.require_moderator || item.command?.requiresModerator || item.command?.requiresMod"
              size="x-small"
              color="blue"
              variant="tonal"
              class="command-row__chip"
            >
              Mod
            </v-chip>

            <v-chip
              v-else-if="item.command?.require_vip || item.command?.requiresVip"
              size="x-small"
              color="pink"
              variant="tonal"
              class="command-row__chip"
            >
              VIP
            </v-chip>

            <v-chip
              v-else-if="item.command?.require_subscriber || item.command?.requiresSubscriber"
              size="x-small"
              color="purple-lighten-1"
              variant="tonal"
              class="command-row__chip"
            >
              Sub
            </v-chip>

            <v-chip
              v-else-if="item.command?.require_follower || item.command?.requiresFollower"
              size="x-small"
              color="cyan"
              variant="tonal"
              class="command-row__chip"
            >
              Follower
            </v-chip>
          </div>

          <div class="command-row__actions">
            <v-switch
              :model-value="commandRuntimeEnabled(item)"
              :disabled="reloadInProgress"
              density="compact"
              hide-details
              inset
              color="primary"
              class="command-row__toggle"
              @update:model-value="toggleCommandEnabled(item, Boolean($event))"
            />

            <v-btn
              size="small"
              variant="tonal"
              color="primary"
              :disabled="reloadInProgress || workingAction !== null"
              @click="openEditor(item)"
            >
              <v-icon icon="mdi-pencil" />
              <span class="d-none d-sm-inline ml-1">
                {{ $t('common.edit') }}
              </span>
            </v-btn>

            <v-btn
              size="small"
              variant="tonal"
              color="red"
              :loading="workingName === item.name && workingAction === 'delete'"
              :disabled="reloadInProgress || (workingAction !== null && workingName !== item.name)"
              @click="openDeleteDialog(item)"
            >
              <v-icon icon="mdi-delete" />
              <span class="d-none d-sm-inline ml-1">
                {{ $t('common.delete') }}
              </span>
            </v-btn>
          </div>
        </div>
      </div>
    </v-card-text>

    <CommandDialog
      ref="commandDialogRef"
      v-model="commandDialog"
      :command-entry="selectedCommand"
      :loading="workingAction === 'create' || workingAction === 'save' || workingAction === 'read'"
      :disabled="reloadInProgress"
      @save="saveCommandDialog"
    />

    <v-dialog v-model="deleteDialog" max-width="420">
      <v-card>
        <v-card-title>{{ $t('commands.delete') || 'Delete command' }}</v-card-title>
        <v-card-text>
          {{ $t('commands.deleteConfirm') || 'Delete this command?' }}
          <strong v-if="selectedCommand?.name">!{{ selectedCommand.name }}</strong>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="reloadInProgress" @click="deleteDialog = false">{{ $t('common.cancel') || 'Cancel' }}</v-btn>
          <v-btn color="error" variant="tonal" :loading="workingAction === 'delete'" :disabled="reloadInProgress" @click="confirmDeleteCommand">
            {{ $t('common.delete') || 'Delete' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script lang="ts">
import { mapState } from 'pinia'
import { useAppStore } from '@/stores/app'
import { getWebsocketClient } from '@/plugins/websocketInstance'
import StorageCard from '@/components/cards/StorageCard.vue'
import UploadCard from '@/components/cards/UploadCard.vue'
import CommandDialog from '@/components/dialogs/CommandDialog.vue'

type CommandEntry = { name: string; command: any; file?: string }

export default {
  name: 'Commands',

  components: {
    StorageCard,
    UploadCard,
    CommandDialog,
  },

  data() {
    return {
      searchQuery: '',
      uploading: false,
      errorMessage: '',
      commandDialog: false,
      deleteDialog: false,
      selectedCommand: null as CommandEntry | null,
      workingName: null as string | null,
      workingAction: null as string | null,
      togglePending: {} as Record<string, boolean>,
    }
  },

  computed: {
    ...mapState(useAppStore, ['getCommands', 'getRestApi', 'getReloadUpdate', 'getCurrencies']),

    reloadInProgress(): boolean {
      return this.getReloadUpdate?.finished !== true
    },

    commandList(): CommandEntry[] {
      return Object.entries(this.getCommands ?? {})
        .map(([name, command]) => ({ name, command, file: (command as any)?.file ?? `${name}.yaml` }))
        .sort((a, b) => a.name.localeCompare(b.name))
    },

    filteredCommands(): CommandEntry[] {
      const query = String(this.searchQuery ?? '').trim().toLowerCase()
      if (!query) return this.commandList

      return this.commandList.filter((item) => {
        return item.name.toLowerCase().includes(query) || JSON.stringify(item.command ?? {}).toLowerCase().includes(query)
      })
    },
  },

  methods: {
    commandCosts(command: any): Array<{ currency: string; amount: number }> {
      const costs = command?.costs ?? command?.cost
      const list = Array.isArray(costs) ? costs : (costs && typeof costs === 'object' ? [costs] : [])
      return list.filter((cost: any) => cost?.currency && Number(cost?.amount) > 0)
    },

    currencyName(key: string) {
      return ((this.getCurrencies ?? []) as any[]).find(currency => currency.key === String(key).toLowerCase())?.name ?? key
    },

    async requestWebsocket(method: string, params: Record<string, any> = {}, timeout = 20_000): Promise<any> {
      const client = getWebsocketClient()
      if (!client) throw new Error('websocket is not connected')
      const response = await client.request(method, params, timeout)
      return response?.params ?? response
    },

    unwrapResponse(response: any, method = ''): any {
      const resultKey = method ? `result_${method}` : ''
      const candidates = [response, response?.data, response?.payload, response?.result, response?.data?.result].filter(Boolean)

      if (resultKey) {
        for (const candidate of candidates) {
          if (candidate?.[resultKey] !== undefined) return candidate[resultKey]
        }
      }

      for (const candidate of candidates) {
        if (candidate?.error) throw new Error(candidate.error?.message ?? candidate.error)
        if (candidate?.message && candidate?.error === true) throw new Error(candidate.message)
      }

      return response?.data ?? response
    },

    async requestEndpoint(method: string, endpoint: string, params: Record<string, any> = {}, timeout = 20_000): Promise<any> {
      try {
        const response = await this.requestWebsocket(method, params, timeout)
        return this.unwrapResponse(response, method)
      } catch (websocketError) {
        const response = await fetch(`${this.getRestApi}/api/${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        })
        const data = await response.json().catch(() => ({}))
        const payload = data?.data ?? data
        if (!response.ok || payload?.error || data?.error) throw new Error(payload?.message ?? payload?.error ?? data?.error ?? `${endpoint} failed`)
        return payload
      }
    },

    commandAliasCount(item: CommandEntry): number {
      const aliases = Array.isArray(item.command?.aliases)
        ? item.command.aliases
        : Array.isArray(item.command?.alias)
          ? item.command.alias
          : []

      return aliases.length
    },

    commandParamCount(item: CommandEntry): number {
      return Array.isArray(item.command?.params) ? item.command.params.length : 0
    },


    commandRuntimeEnabled(item: CommandEntry): boolean {
      if (typeof item.command?.runtime_enabled === 'boolean') {
        return item.command.runtime_enabled
      }

      return item.command?.enabled !== false
    },

    async toggleCommandEnabled(item: CommandEntry, enabled: boolean) {
      if (this.reloadInProgress || this.togglePending[item.name]) return

      this.togglePending[item.name] = true
      this.errorMessage = ''

      try {
        await this.requestEndpoint(
          'commands_toggle',
          'commands/toggle',
          {
            name: item.name,
            enabled: enabled === true,
          },
        )
      } catch (error: any) {
        this.errorMessage = error?.message ?? 'failed to toggle command'
      } finally {
        delete this.togglePending[item.name]
      }
    },

    openCreateDialog() {
      if (this.reloadInProgress) return
      this.selectedCommand = null
      this.commandDialog = true
      this.$nextTick(() => (this.$refs.commandDialogRef as any)?.open?.())
    },

    async openEditor(item: CommandEntry) {
      if (this.reloadInProgress) return
      this.workingName = item.name
      this.workingAction = 'read'
      this.errorMessage = ''

      try {
        const data = await this.requestEndpoint('commands_read', 'commands/read', {
          path: item.file,
          file: item.file,
          name: item.name,
        })

        const command = data?.command ?? data?.data?.command ?? data

        this.selectedCommand = {
          ...item,
          file: data?.path ?? data?.file ?? item.file,
          command: {
            ...(item.command ?? {}),
            ...(command ?? {}),
          },
        }

        this.commandDialog = true
        await this.$nextTick()
        ;(this.$refs.commandDialogRef as any)?.open?.()
      } catch (error: any) {
        this.errorMessage = error?.message ?? 'command read failed'
      } finally {
        this.workingName = null
        this.workingAction = null
      }
    },

    openDeleteDialog(item: CommandEntry) {
      if (this.reloadInProgress) return
      this.selectedCommand = item
      this.deleteDialog = true
    },

    async uploadFiles(files: File[] | FileList) {
      if (this.reloadInProgress) return
      const fileList = Array.from(files as ArrayLike<File>)
      if (fileList.length === 0) return

      this.uploading = true
      this.errorMessage = ''

      try {
        const formData = new FormData()
        fileList.forEach((file) => formData.append('files', file))

        const response = await fetch(`${this.getRestApi}/api/commands/upload`, { method: 'POST', body: formData })
        const data = await response.json().catch(() => ({}))
        const payload = data?.data ?? data

        if (!response.ok || payload?.error || data?.error) throw new Error(payload?.message ?? payload?.error ?? 'command upload failed')

        await (this.$refs.storageCard as any)?.fetchStorageInfo?.()
        ;(this.$refs.uploadCard as any)?.reset?.()
      } catch (error: any) {
        this.errorMessage = error?.message ?? 'command upload failed'
      } finally {
        this.uploading = false
      }
    },

    async saveCommandDialog(payload: any) {
      if (this.selectedCommand) {
        return this.saveCommand(payload)
      }
      return this.createCommand(payload)
    },

    async createCommand(payload: any) {
      if (this.reloadInProgress) return
      this.workingName = payload?.name ?? null
      this.workingAction = 'create'
      this.errorMessage = ''

      try {
        await this.writeCommand(payload)
        this.commandDialog = false
        await (this.$refs.storageCard as any)?.fetchStorageInfo?.()
      } catch (error: any) {
        this.errorMessage = error?.message ?? 'create command failed'
      } finally {
        this.workingName = null
        this.workingAction = null
      }
    },

    async saveCommand(payload: any) {
      if (this.reloadInProgress) return
      this.workingName = payload?.name ?? null
      this.workingAction = 'save'
      this.errorMessage = ''

      try {
        await this.writeCommand(payload)
        this.commandDialog = false
        await (this.$refs.storageCard as any)?.fetchStorageInfo?.()
      } catch (error: any) {
        this.errorMessage = error?.message ?? 'save command failed'
      } finally {
        this.workingName = null
        this.workingAction = null
      }
    },

    async writeCommand(payload: any) {
      const name = this.normalizeName(payload.name)
      const assetName = payload.asset || `command_${name}`
      const macroName = payload.macro || `command_${name}`

      const commandContent = this.yamlDump({
        name,
        enabled: payload.enabled !== false,
        bypass_interaction_queue: payload.bypass_interaction_queue === true,
        single_use: payload.single_use ?? 'none',
        user_list_mode: payload.user_list_mode ?? 'none',
        users: Array.isArray(payload.users) ? payload.users : [],
        aliases: payload.aliases ?? [],
        params: payload.params ?? [],
        asset: assetName,
        macro: macroName,
        userCooldown: payload.userCooldown || undefined,
        globalCooldown: payload.globalCooldown || undefined,
        enforce_primary: payload.enforce_primary === true,
        requiresBroadcaster: payload.requiresBroadcaster === true,
        require_follower: payload.require_follower === true,
        minimum_follow_seconds: Math.max(0, Number(payload.minimum_follow_seconds ?? 0) || 0),
        require_subscriber: payload.require_subscriber === true,
        minimum_sub_tier: Math.max(0, Number(payload.minimum_sub_tier ?? 0) || 0),
        minimum_sub_months: Math.max(0, Number(payload.minimum_sub_months ?? 0) || 0),
        require_vip: payload.require_vip === true,
        require_moderator: payload.require_moderator === true,
        costs: Array.isArray(payload.costs) && payload.costs.length ? payload.costs : undefined,
      })

      await this.requestEndpoint('commands_edit', 'commands/edit', {
        path: payload.path ?? `${name}.yaml`,
        name,
        content: commandContent,
      })

      await this.requestEndpoint('macro_edit', 'macro/edit', {
        path: `${macroName}.yaml`,
        name: macroName,
        content: payload.macroContent || this.defaultMacroContent(macroName),
      })
    },

    async confirmDeleteCommand() {
      if (this.reloadInProgress) return
      if (!this.selectedCommand) return

      this.workingName = this.selectedCommand.name
      this.workingAction = 'delete'
      this.errorMessage = ''

      try {
        await this.requestEndpoint('commands_delete', 'commands/delete', {
          path: this.selectedCommand.file,
          name: this.selectedCommand.name,
        })
        this.deleteDialog = false
        this.selectedCommand = null
        await (this.$refs.storageCard as any)?.fetchStorageInfo?.()
      } catch (error: any) {
        this.errorMessage = error?.message ?? 'delete command failed'
      } finally {
        this.workingName = null
        this.workingAction = null
      }
    },

    normalizeName(value: any) {
      return String(value ?? '')
        .trim()
        .replace(/^!+/, '')
        .replace(/^command_/, '')
        .replace(/\s+/g, '_')
        .replace(/[^\p{L}\p{N}_.-]+/gu, '_')
        .replace(/^_+|_+$/g, '')
    },

    defaultMacroContent(name: string) {
      return `name: ${name}\napis: []\ntasks: []\n`
    },

    yamlDump(value: any) {
      const lines: string[] = []
      for (const [key, rawValue] of Object.entries(value)) {
        if (rawValue === undefined || rawValue === null || rawValue === '') continue
        if (rawValue === false && key !== 'enabled') continue
        if (Array.isArray(rawValue)) {
          if (rawValue.length === 0) {
            lines.push(`${key}: []`)
          } else {
            lines.push(`${key}:`)
            rawValue.forEach((item: any) => {
              if (item && typeof item === 'object') {
                lines.push(`  - ${Object.entries(item).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n    ')}`)
              } else {
                lines.push(`  - ${JSON.stringify(item)}`)
              }
            })
          }
          continue
        }
        lines.push(`${key}: ${JSON.stringify(rawValue)}`)
      }
      return `${lines.join('\n')}\n`
    },
  },
}
</script>

<style scoped lang="scss">
.command-list {
  overflow: hidden;
  border-radius: 4px;
}

.command-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 56px;
  padding: 8px 14px;
  background: rgb(var(--v-theme-grey-darken-4));
  border-bottom: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.command-row__content {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;
}


.command-row__name {
  min-width: 0;
  font-weight: 500;
}

.command-row__chip {
  flex: 0 0 auto;
}

.command-row__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.command-row__toggle {
  flex: 0 0 auto;
  margin-right: 2px;
}

.min-width-0 {
  min-width: 0;
}

@media (max-width: 600px) {
  .command-row {
    padding-inline: 10px;
  }

  .command-row__content {
    gap: 6px;
  }

  .command-row__actions {
    gap: 4px;
  }

  .command-row__actions .v-btn {
    min-width: 36px;
    padding-inline: 8px;
  }
}
</style>
