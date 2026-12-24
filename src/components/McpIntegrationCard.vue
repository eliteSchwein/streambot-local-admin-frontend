<template>
  <v-card class="integration-card" color="grey-darken-4" elevation="0">
    <v-card-title class="d-flex align-center justify-space-between">
      <div class="d-flex align-center ga-2">
        <v-icon icon="mdi-connection" />
        <span>{{ $t('integrations.ui.mcp.title') }}</span>
      </div>
      <v-chip v-if="state" size="x-small" variant="tonal" :color="state.running ? 'success' : 'grey'">
        {{ state.running ? $t('integrations.ui.mcp.running') : $t('integrations.ui.mcp.stopped') }}
      </v-chip>
    </v-card-title>

    <v-card-text class="pt-2">
      <p class="mb-3">{{ $t('integrations.ui.mcp.description') }}</p>

      <v-progress-linear v-if="loading" indeterminate class="mb-3" />
      <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mb-3">{{ error }}</v-alert>

      <v-list v-if="tokens.length" density="compact" class="mb-3" rounded>
        <v-list-item v-for="token in tokens" :key="token.id" :title="token.name">
          <template #subtitle>
            {{ token.last_used ? $t('integrations.ui.mcp.lastUsed', { time: formatTime(token.last_used) }) : $t('integrations.ui.mcp.unused') }}
          </template>
          <template #append>
            <v-menu v-if="confirmId !== token.id" location="bottom end">
              <template #activator="{ props: menu }">
                <v-btn
                  v-bind="menu"
                  size="small"
                  variant="tonal"
                  append-icon="mdi-menu-down"
                  :prepend-icon="MCP_PROFILE_STYLES[token.profile].icon"
                  :color="MCP_PROFILE_STYLES[token.profile].color"
                  :disabled="busy"
                  :aria-label="$t('integrations.ui.mcp.changeProfile', { name: token.name, profile: $t(`integrations.ui.mcp.profiles.${token.profile}`) })"
                >
                  {{ $t(`integrations.ui.mcp.profiles.${token.profile}`) }}
                </v-btn>
              </template>
              <v-list density="compact" max-width="380">
                <v-list-item
                  v-for="option in MCP_PROFILES"
                  :key="option"
                  :active="option === token.profile"
                  :prepend-icon="MCP_PROFILE_STYLES[option].icon"
                  :title="$t(`integrations.ui.mcp.profiles.${option}`)"
                  @click="setProfile(token, option)"
                >
                  <div class="text-caption text-medium-emphasis">{{ $t(`integrations.ui.mcp.profileHints.${option}`) }}</div>
                </v-list-item>
              </v-list>
            </v-menu>
            <template v-if="confirmId === token.id">
              <v-btn size="small" color="error" variant="tonal" :loading="busy" @click="revoke(token)">{{ $t('integrations.ui.mcp.revoke') }}</v-btn>
              <v-btn size="small" variant="text" :disabled="busy" @click="confirmId = ''">{{ $t('common.cancel') }}</v-btn>
            </template>
            <v-btn
              v-else
              size="small"
              variant="text"
              color="error"
              icon="mdi-delete-outline"
              :disabled="busy"
              :title="$t('integrations.ui.mcp.revokeToken', { name: token.name })"
              :aria-label="$t('integrations.ui.mcp.revokeToken', { name: token.name })"
              @click="confirmId = token.id"
            />
          </template>
        </v-list-item>
      </v-list>
      <p v-else-if="state" class="text-medium-emphasis mb-3">{{ $t('integrations.ui.mcp.empty') }}</p>

      <v-alert v-if="changedToken" type="info" variant="tonal" density="compact" class="mb-3" closable @click:close="changedToken = ''">
        {{ $t('integrations.ui.mcp.profileChanged', { name: changedToken }) }}
      </v-alert>

      <v-form @submit.prevent="create">
        <v-select
          v-model="clientId"
          :items="clients"
          item-value="id"
          :label="$t('integrations.ui.mcp.client')"
          :prepend-inner-icon="client.icon"
          density="compact"
          variant="outlined"
        />
        <v-text-field v-model="name" :label="$t('integrations.ui.mcp.name')" maxlength="60" density="compact" variant="outlined" />
        <McpProfilePicker v-model="profile" class="mb-4" />
        <v-btn type="submit" color="primary" prepend-icon="mdi-key-plus" :loading="busy" :disabled="!name.trim() || !state">
          {{ $t('integrations.ui.mcp.create') }}
        </v-btn>
        <v-btn v-if="!secret" class="ml-2" variant="text" :disabled="!state" :aria-expanded="showSetup" @click="showSetup = !showSetup">
          {{ $t(showSetup ? 'integrations.ui.mcp.hideSetup' : 'integrations.ui.mcp.showSetup') }}
        </v-btn>
      </v-form>

      <v-alert v-if="secret" type="success" variant="tonal" density="compact" class="mt-3" closable @click:close="secret = ''">
        {{ $t('integrations.ui.mcp.shownOnce') }}
        <div class="d-flex align-center ga-2 mt-1">
          <code class="mcp-text flex-grow-1">{{ secret }}</code>
          <CopyButton :content="secret" :aria-label="$t('integrations.ui.mcp.copyToken')" />
        </div>
      </v-alert>

      <section v-if="(secret || showSetup) && state" class="mt-3" :aria-label="$t('integrations.ui.mcp.setupTitle', { name: client.title })">
        <div class="text-subtitle-1 mb-2">{{ $t('integrations.ui.mcp.setupTitle', { name: client.title }) }}</div>
        <p v-if="!secret" class="text-medium-emphasis mb-2">{{ $t('integrations.ui.mcp.placeholder', { placeholder: TOKEN_PLACEHOLDER }) }}</p>
        <div v-for="step in steps" :key="step.label" class="mb-3">
          <div class="text-caption mb-1">{{ step.label }}</div>
          <div class="mcp-step d-flex align-start ga-2 pa-2 rounded">
            <pre class="mcp-text flex-grow-1">{{ step.text }}</pre>
            <CopyButton :content="step.text" :aria-label="$t('integrations.ui.mcp.copy', { name: step.label })" />
          </div>
        </div>
      </section>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getWebsocketClient } from '@/plugins/websocketInstance'
import { useAppStore } from '@/stores/app'
import eventBus from '@/eventBus'
import { MCP_CLIENTS } from '@/helper/McpClients'
import { MCP_PROFILE_STYLES, MCP_PROFILES, type McpProfile } from '@/helper/McpProfiles'

interface McpToken { id: string, name: string, profile: McpProfile, created_at: string, last_used: string | null }
interface McpState { running: boolean, port: number, tokens: McpToken[] }

const TOKEN_PLACEHOLDER = 'YOUR_TOKEN'

const { t, locale } = useI18n()
const state = ref<McpState | null>(null)
const loading = ref(false)
const busy = ref(false)
const error = ref('')
const secret = ref('')
const confirmId = ref('')
/** Name of the token whose profile was just changed. */
const changedToken = ref('')
const clientId = ref('claude-code')
const name = ref('Claude Code')
const showSetup = ref(false)
const profile = ref<McpProfile>('read_only')

const tokens = computed(() => state.value?.tokens ?? [])
const url = computed(() => `http://${location.hostname}:${state.value?.port}/mcp`)
const clients = computed(() => MCP_CLIENTS.map(client => ({ ...client, title: client.title || t('integrations.ui.mcp.otherClient') })))
const client = computed(() => clients.value.find(({ id }) => id === clientId.value) ?? clients.value[0])
const steps = computed(() => {
  const { file, text, check } = client.value.setup(url.value, secret.value || TOKEN_PLACEHOLDER)
  const label = file ? t('integrations.ui.mcp.steps.file', { file }) : t(clientId.value === 'other' ? 'integrations.ui.mcp.steps.values' : 'integrations.ui.mcp.steps.command')
  return [
    { label, text },
    ...(check ? [{ label: t('integrations.ui.mcp.steps.check'), text: check }] : []),
    { label: t('integrations.ui.mcp.steps.try'), text: t(`integrations.ui.mcp.examples.${profile.value}`) },
  ]
})

// The client is a good name for the token, as long as the user has not typed their own.
watch(clientId, (_, previous) => {
  const suggested = MCP_CLIENTS.find(({ id }) => id === previous)?.title ?? ''
  if (!name.value || name.value === suggested) name.value = MCP_CLIENTS.find(({ id }) => id === clientId.value)?.title ?? ''
})

function formatTime(value: string): string {
  return new Date(value).toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'short' })
}

async function request<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const client = getWebsocketClient()
  if (!client) throw new Error(t('integrations.ui.errors.websocketDisconnected'))
  // API errors are part of the result, protocol errors reject the request.
  const result = (await client.request(method, params))?.params
  if (result?.error) throw new Error(String(result.error))
  return result as T
}

/** Runs one action, showing its error. Answers whether it worked. */
async function attempt(action: () => Promise<void>): Promise<boolean> {
  error.value = ''
  try {
    await action()
    return true
  } catch (cause: any) {
    error.value = String(cause?.error?.message ?? cause?.message ?? cause)
    return false
  }
}

async function load() {
  loading.value = true
  await attempt(async () => { state.value = await request<McpState>('mcp_tokens') })
  loading.value = false
}

async function change(action: () => Promise<void>) {
  busy.value = true
  if (await attempt(action)) await load()
  busy.value = false
}

const create = () => change(async () => {
  secret.value = (await request<{ token: string }>('mcp_token_create', { name: name.value.trim(), profile: profile.value })).token
  name.value = ''
})

function setProfile(token: McpToken, profile: McpProfile) {
  if (profile === token.profile) return
  changedToken.value = ''
  void change(async () => {
    await request('mcp_token_profile', { id: token.id, profile })
    changedToken.value = token.name
  })
}

const revoke = (token: McpToken) => change(async () => {
  await request('mcp_token_revoke', { id: token.id })
  confirmId.value = ''
})

onMounted(() => {
  eventBus.$on('websocket:connected', load)
  if (useAppStore().isWebsocketConnected) void load()
})
onBeforeUnmount(() => eventBus.$off('websocket:connected', load))
</script>

<style scoped>
.mcp-text {
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
}

.mcp-step {
  background: rgba(0, 0, 0, 0.25);
}
</style>
