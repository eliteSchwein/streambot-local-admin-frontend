// Utilities
import type { DashboardCard } from '@/helper/DashboardCards'
import type { McpActivity } from '@/helper/McpActivity'
import { defineStore } from 'pinia'
import { setI18nLanguage } from '@/plugins/i18n'

const startupStates = ['loading', 'failed', 'pending', 'ready'] as const
type StartupState = (typeof startupStates)[number]

export interface StartupComponent {
  id: string
  state: StartupState
}

/** A moderator that has the cloud panel of this bot open or was kicked from it. */
export interface CloudModerator {
  id: string
  login: string
  display_name: string
}

/** Another bot of the streamer and what it may do on this one. */
export interface Bot2BotPeer {
  id: string
  name: string
  online: boolean
  /** `false`: only the stored rules, the bot is neither paired nor listed by the cloud right now. */
  known: boolean
  /** Listed by the cloud. */
  cloud?: boolean
  /** Paired on the local network. */
  lan?: { online: boolean, problem: string } | null
  allow_alerts: boolean
  allowed_macros: string[]
  allowed_events: string[]
  forward_events: string[]
  /** The sound between the bots. All of it is missing on older bots. */
  refuse_audio?: boolean
  /** Ids of the microphones of this bot that it gets. */
  send_microphones?: string[]
  /** What it sends, by the ids there. */
  received_microphones?: { id: string, name: string }[]
  audio?: { sending: boolean, problem: string, receiving: { kind: 'mix' | 'microphone', name?: string }[] } | null
  /** Name of the output that sends to it. */
  audio_output?: string | null
  /** The search for it on the local network. */
  search?: { searching: boolean, problem: string } | null
}

export interface Bot2BotState {
  peers: Bot2BotPeer[]
  /** Events that can be sent to other bots. */
  events: string[]
}

interface BackendStatus {
  ready: boolean
  dashboardReady: boolean
}

function initialDashboardCardData() {
  return {
    interactions: [] as any[],
    twitchUserList: { channel: null, updated_at: null, total: 0, streamer: [] as any[], moderator: [] as any[], vips: [] as any[], normal: [] as any[] },
    channelPoints: {
      active: [] as any[],
      all: [] as any[]
    },
    audioData: {} as Record<string, any>,
    audioOutputs: {} as Record<string, any>,
    audioPresets: {} as Record<string, any>,
    obsSceneData: [] as any[],
    obsSceneDataByConnection: {} as Record<string, any[]>,
    macros: {} as Record<string, any>,
    commands: {} as Record<string, any>,
    autoMacros: [] as any[],
    rotatingScenes: {} as Record<string, any>,
    giveaway: {} as Record<string, any>,
    yoloboxData: {} as Record<string, any>,
    obsAudioData: {} as Record<string, any>,
    obsAudioDataByConnection: {} as Record<string, any>,
    musicData: {} as Record<string, any>,
    musicCavaData: {} as Record<string, any>,
    musicPlaylist: {
      files: [] as any[],
      playlist_length: 0,
      current_index: -1,
      window_start: 0,
      window_end: -1,
    },
    integrations: {} as Record<string, any>,
  }
}

export const useAppStore = defineStore('app', {
  state: () => ({
    ...initialDashboardCardData(),
    dashboardCardGeneration: 0,
    assets: {
      assets: [] as any[],
      wleds: [] as any[]
    },
    wledConfigs: {} as Record<string, any>,
    status: null as BackendStatus | null,
    startupComponents: [] as StartupComponent[],
    config: {
      websocketPort: 8100,
      webserverPort: 8105
    },
    systemConfig: {
      language: 'en'
    },
    games: [] as any[],
    alerts: [] as any[],
    websocket: {
      connected: false,
      connecting: false
    },
    shieldMode: false,
    twitchData: { channel: null as any, category: null as any, live: null as any },
    mcpActivity: [] as McpActivity[],
    /** `null` until the backend sent them. */
    dashboardCards: null as DashboardCard[] | null,
    cloudModerators: { moderators: [] as CloudModerator[], kicked: [] as CloudModerator[] },
    /** `null` until the backend sent it. */
    bot2bot: null as Bot2BotState | null,
    currentGame: {} as Record<string, any>,
    dynamicData: {} as Record<string, any>,
    systemInfo: {
      components: {} as Record<string, any>,
      config: {} as Record<string, any>,
    },
    throttled: false,
    scene: {} as Record<string, any>,
    connections: {} as Record<string, string[]>,
    /** Names of the clients that gave themselves one, by the same key as `connections`. */
    connectionNames: {} as Record<string, string | null>,
    backendConfig: '',
    parsedBackendConfig: {} as Record<string, any>,
    testMode: false,
    voices: {} as Record<string, any>,
    events: {} as Record<string, any>,
    variables: {} as Record<string, any>,
    storage: {} as Record<string, any>,
    currencies: [] as any[],
    // Last batched user change from the backend; `seq` increases on every event.
    usersChanged: { seq: 0, changed: [] as string[], deleted: [] as string[], reset: false },
    /** Goes up whenever an interaction was added to the log. */
    interactionLogRevision: 0,
    // Webcam cloud stream state (notify_webcam_update), null until loaded.
    webcam: null as any,
    settings: {} as Record<string, any>,
    categoryLibrary: {
      enabled: false,
      active_category_id: null as any,
      categories: [] as any[],
    },
    reloadUpdate: {
      finished: true,
    },
    updateManager: {} as Record<string, any>,
    restoreNotification: null as any,
    speedtest: {
      running: false,
      stage: 'idle',
      ping_ms: null,
      download_mbps: null,
      upload_mbps: null,
      error: null,
      started_at: null,
      finished_at: null,
    },
  }),
  getters: {
    getConfig: (state) => state.config,
    getSystemConfig: (state) => state.systemConfig,
    getLanguage: (state) => (state.settings as any)?.language ?? 'en',
    getWebsocket: (state) => {
      return `ws://${location.hostname}:${state.config.websocketPort}`
    },
    getRestApi: (state) => {
      return `http://${location.hostname}:${state.config.webserverPort}`
    },
    getGames: (state) => state.games,
    getAlerts: (state) => state.alerts,
    getInteractions: (state) => state.interactions,
    isWebsocketConnected: (state) => state.websocket.connected,
    isWebsocketConnecting: (state) => state.websocket.connecting,
    getCurrentGame: (state) => state.currentGame,
    isShieldActive: (state) => state.shieldMode,
    getTwitchData: (state) => state.twitchData,
    getCloudModerators: (state) => state.cloudModerators,
    getBot2Bot: (state) => state.bot2bot,
    getTwitchUserList: (state) => state.twitchUserList,
    getChannelPoints: (state) => state.channelPoints,
    getAudioData: (state) => state.audioData,
    getSystemInfo: (state) => state.systemInfo,
    isThrottled: (state) => state.throttled,
    getScene: (state) => state.scene,
    getConnections: (state) => state.connections,
    getConnectionNames: (state) => state.connectionNames,
    getBackendConfig: (state) => state.backendConfig,
    getParsedBackendConfig: (state) => state.parsedBackendConfig,
    getObsSceneData: (state) => state.obsSceneData,
    getObsSceneDataByConnection: (state) => state.obsSceneDataByConnection,
    getObsSceneDataForConnection: (state) => (connection = 'default') => {
      const name = String(connection || 'default')
      return state.obsSceneDataByConnection[name] ?? (name === 'default' ? state.obsSceneData : [])
    },
    getTestMode: (state) => state.testMode,
    getVoices: (state) => state.voices,
    getMacros: (state) => state.macros,
    getCommands: (state) => state.commands,
    getAutoMacros: (state) => state.autoMacros,
    getRotatingScenes: (state) => state.rotatingScenes,
    getEvents: (state) => state.events,
    getVariables: (state) => state.variables,
    getGiveaway: (state) => state.giveaway,
    getYoloboxData: (state) => state.yoloboxData,
    getObsAudioData: (state) => state.obsAudioData,
    getObsAudioDataByConnection: (state) => state.obsAudioDataByConnection,
    getObsAudioDataForConnection: (state) => (connection = 'default') => {
      const name = String(connection || 'default')
      return state.obsAudioDataByConnection[name] ?? (name === 'default' ? state.obsAudioData : {})
    },
    getAssets: (state) => state.assets,
    getWledConfigs: (state) => state.wledConfigs,
    getStatus: (state) => state.status,
    getMusicData: (state) => state.musicData,
    getMusicCavaData: (state) => state.musicCavaData,
    getMusicPlaylist: (state) => state.musicPlaylist,
    getAudioOutput: (state) => state.audioOutputs,
    getAudioOutputs: (state) => state.audioOutputs,
    getAudioPresets: (state) => state.audioPresets,
    getDynamicData: (state) => state.dynamicData,
    getStorage: (state) => state.storage,
    getIntegrations: (state) => state.integrations,
    getCurrencies: (state) => state.currencies,
    getUsersChanged: (state) => state.usersChanged,
    hasPostgresConnected: (state) => Boolean((state.integrations as any)?.postgres?.connected),
    getSettings: (state) => state.settings,
    getCategoryLibrary: (state) => state.categoryLibrary,
    getReloadUpdate: (state) => state.reloadUpdate,
    getUpdateManager: (state) => state.updateManager,
    getRestoreNotification: (state) => state.restoreNotification,
    getSpeedtest: (state) => state.speedtest,

    hasObsEnabled: (state) => {
      const integrations: any = state.integrations ?? {}
      const obsIntegrations = integrations.obs

      if (obsIntegrations?.enabled === false) return false
      if (obsIntegrations?.enabled === true) return true

      if (
        obsIntegrations &&
        typeof obsIntegrations === 'object' &&
        Object.keys(obsIntegrations).length > 0
      ) {
        return true
      }

      const config: any = state.parsedBackendConfig ?? {}

      return Object.entries(config).some(([key, value]: [string, any]) => {
        if (!/^obs/i.test(key)) return false

        if (Array.isArray(value)) {
          return value.some((entry) => Boolean(entry?.ip))
        }

        if (value && typeof value === 'object') {
          return Boolean(value.ip) ||
            Object.values(value).some((entry: any) => Boolean(entry?.ip))
        }

        return false
      })
    },

    hasYoloboxEnabled: (state) => {
      return Boolean((state.integrations as any)?.yolobox?.enabled)
    },

    hasTwitchEnabled: (state) => {
      const twitch: any = (state.integrations as any)?.twitch

      if (!twitch || typeof twitch !== 'object') return false

      return twitch.control === true || twitch.message === true
    },

    hasOllamaEnabled: (state) => {
      return Boolean((state.integrations as any)?.ollama?.enabled)
    },

    hasWledEnabled: (state) => {
      const wled: any = (state.integrations as any)?.wled

      if (wled && typeof wled === 'object' && Object.keys(wled).length > 0) {
        return true
      }

      if (Object.keys(state.wledConfigs ?? {}).length > 0) {
        return true
      }

      return Array.isArray(state.assets?.wleds) && state.assets.wleds.length > 0
    },

    hasApiWebsite: (state) => {
      const parsedConfig: any = state.parsedBackendConfig ?? {}
      const rawConfig = String(state.backendConfig ?? '')

      if (parsedConfig?.api?.website) return true
      if (parsedConfig?.['api website']) return true
      if (parsedConfig?.api_website) return true
      if (parsedConfig?.website?.api) return true

      const hasRecursiveApiWebsite = (value: any): boolean => {
        if (!value || typeof value !== 'object') return false

        for (const key in value) {
          const normalizedKey = String(key).toLowerCase().replace(/[_.-]+/g, ' ').trim()

          if (normalizedKey === 'api website' && Boolean(value[key])) {
            return true
          }

          if (normalizedKey === 'api') {
            const apiValue = value[key]
            if (apiValue?.website) return true
            if (apiValue?.['website']) return true
          }

          if (hasRecursiveApiWebsite(value[key])) {
            return true
          }
        }

        return false
      }

      return hasRecursiveApiWebsite(parsedConfig) || /(^|\n)\s*\[?api\s+website\]?/i.test(rawConfig)
    },
  },
  actions: {
    async fetchConfig() {
      const request = await fetch(`/config.json`, {
        cache: "no-store",
        signal: AbortSignal.timeout(2000)
      })

      if(!request.ok) {
        throw new Error(`Failed to load config.json: ${request.status}`)
      }

      const config = await request.json()

      this.$patch(state => state.config = {
        ...config,
        websocketPort: config?.websocket?.port ?? 8100,
        webserverPort: config?.webserver?.port ?? 8105,
      })

      if(typeof config?.language === 'string') {
        setI18nLanguage(config.language)
      }
    },
    async fetchGames() {
      const request = await fetch(`${this.getRestApi}/api/games/all`, { cache: "no-store" })
      const data = (await request.json()).data

      this.games = data

      this.$patch(state => state.games = data)
    },
    setAlerts(alerts: []) {
      this.alerts = alerts
      this.$patch(state => state.alerts = alerts)
    },
    setInteractions(interactions: any[]) {
      const normalized = Array.isArray(interactions) ? interactions : []
      this.interactions = normalized
      this.$patch(state => state.interactions = normalized)
    },
    upsertInteraction(interaction: any) {
      if (!interaction?.uuid) return

      const index = this.interactions.findIndex((item: any) => item?.uuid === interaction.uuid)
      if (index >= 0) {
        this.interactions[index] = {
          ...this.interactions[index],
          ...interaction,
        }
      } else {
        this.interactions.push(interaction)
      }

      this.$patch(state => state.interactions = [...this.interactions])
    },
    removeInteraction(uuid: string) {
      this.interactions = this.interactions.filter((item: any) => item?.uuid !== uuid)
      this.$patch(state => state.interactions = [...this.interactions])
    },
    setWebsocketConnected(connected: boolean) {
      const disconnected = this.websocket.connected && !connected

      this.$patch(state => {
        state.websocket.connected = connected
        if (!disconnected) return

        const integrations = state.integrations as { obs?: Record<string, unknown> }
        const obsConnections = new Set([
          ...Object.keys(integrations.obs ?? {}),
          ...Object.keys(state.obsSceneDataByConnection),
          ...Object.keys(state.obsAudioDataByConnection),
        ])
        const emptyCards = initialDashboardCardData()
        // Keep the connection names so the dashboard retains its configured OBS cards.
        emptyCards.obsSceneDataByConnection = Object.fromEntries(
          Array.from(obsConnections, name => [name, []]),
        )
        Object.assign(state, emptyCards)
        state.dashboardCardGeneration += 1
      })
    },
    setWebsocketConnecting(connecting: boolean) {
      this.websocket.connecting = connecting
      this.$patch(state => state.websocket.connecting = connecting)
    },
    setCurrentGame(currentGame: any) {
      this.currentGame = currentGame
      this.$patch(state => state.currentGame = currentGame)
    },
    setShieldActive(shieldMode: boolean) {
      this.shieldMode = shieldMode
      this.$patch(state => state.shieldMode = shieldMode)
    },
    setTwitchData(twitchData: any) {
      this.twitchData = twitchData ?? { channel: null, category: null, live: null }
      this.$patch(state => state.twitchData = this.twitchData)
    },
    setDashboardCards(cards: unknown) {
      this.dashboardCards = Array.isArray(cards) ? cards as DashboardCard[] : []
    },
    setMcpActivity(entries: unknown) {
      this.mcpActivity = Array.isArray(entries) ? entries as McpActivity[] : []
    },
    setCloudModerators(data: any) {
      const list = (value: unknown) => Array.isArray(value) ? value as CloudModerator[] : []
      this.cloudModerators = { moderators: list(data?.moderators), kicked: list(data?.kicked) }
    },
    setBot2Bot(data: Partial<Bot2BotState> | null | undefined) {
      this.bot2bot = {
        peers: Array.isArray(data?.peers) ? data.peers : [],
        events: Array.isArray(data?.events) ? data.events : [],
      }
    },
    setTwitchUserList(userList: any) {
      const normalized = userList && typeof userList === 'object' ? userList : {}
      const normalizeUsers = (value: any): any[] => {
        if (Array.isArray(value)) return value
        if (!value || typeof value !== 'object') return []
        if (value.id || value.login || value.display_name) return [value]
        return Object.values(value)
      }
      this.twitchUserList = {
        channel: normalized.channel ?? null,
        updated_at: normalized.updated_at ?? null,
        total: Number(normalized.total ?? 0) || 0,
        streamer: normalizeUsers(normalized.streamer),
        moderator: normalizeUsers(normalized.moderator),
        vips: normalizeUsers(normalized.vips),
        normal: normalizeUsers(normalized.normal),
      }
      this.$patch(state => state.twitchUserList = this.twitchUserList)
    },
    setChannelPoints(channelPoints: { active: any[]; all: any[] }) {
      this.channelPoints = channelPoints
      this.$patch(state => state.channelPoints = channelPoints)
    },
    setAudioData(audioData: {}) {
      this.audioData = audioData
      this.$patch(state => state.audioData = audioData)
    },
    setThrottled(throttled: boolean) {
      this.throttled = throttled
      this.$patch(state => state.throttled = throttled)
    },
    setSystemInfo(systemInfo: any) {
      this.systemInfo = systemInfo
      this.$patch(state => state.systemInfo = systemInfo)
    },
    setScene(scene: {}) {
      this.scene = scene
      this.$patch(state => state.scene = scene)
    },
    setConnections(connections: Record<string, string[]>) {
      this.connections = connections
      this.$patch(state => state.connections = connections)
    },
    setConnectionNames(names: Record<string, string | null>) {
      this.connectionNames = names
    },
    setBackendConfig(config: string, parsedConfig: any) {
      this.backendConfig = config
      this.parsedBackendConfig = parsedConfig

      this.$patch(state => state.backendConfig = config)
      this.$patch(state => state.parsedBackendConfig = parsedConfig)

      if (parsedConfig?.system_config) {
        this.setSystemConfig(parsedConfig.system_config)
      }
    },
    setSystemConfig(systemConfig: any) {
      const mergedSystemConfig = {
        ...this.systemConfig,
        ...systemConfig
      }

      this.systemConfig = mergedSystemConfig
      this.$patch(state => state.systemConfig = mergedSystemConfig)
    },
    setSystemLanguage(language: string) {
      const normalizedLanguage = setI18nLanguage(language)

      this.settings = {
        ...this.settings,
        language: normalizedLanguage
      }

      this.$patch(state => state.settings = this.settings)
    },
    setObsSceneDataForConnection(connection: any, sceneData: any) {
      const name = String(connection ?? 'default').trim() || 'default'
      const entries = Array.isArray(sceneData)
        ? sceneData
        : (sceneData == null ? [] : [sceneData])

      const nextByConnection = {
        ...(this.obsSceneDataByConnection ?? {}),
        [name]: entries,
      }

      this.obsSceneDataByConnection = nextByConnection

      // The legacy field represents the primary/default OBS only. Keeping it
      // that way avoids leaking one OBS instance into another old editor.
      if (name === 'default') {
        this.obsSceneData = entries
      }

      this.$patch(state => {
        state.obsSceneDataByConnection = nextByConnection
        if (name === 'default') state.obsSceneData = entries
      })
    },
    setObsSceneData(obsSceneData: any) {
      const nextByConnection: Record<string, any[]> = {}

      const add = (connection: any, value: any) => {
        const name = String(connection ?? 'default').trim() || 'default'
        const entries = Array.isArray(value) ? value : (value == null ? [] : [value])
        nextByConnection[name] = [...(nextByConnection[name] ?? []), ...entries]
      }

      if (Array.isArray(obsSceneData)) {
        const hasConnectionMetadata = obsSceneData.some((entry: any) =>
          entry && typeof entry === 'object' && (entry.obs_id ?? entry.obsId ?? entry.connection)
        )

        if (hasConnectionMetadata) {
          for (const entry of obsSceneData) {
            const connection = entry?.obs_id ?? entry?.obsId ?? entry?.connection ?? 'default'
            // Keep the canvas/root object intact. It may carry canvas metadata in addition to scenes.
            const value = entry?.data ?? entry
            add(connection, value)
          }
        } else {
          Object.assign(nextByConnection, this.obsSceneDataByConnection ?? {})
          nextByConnection.default = []
          add('default', obsSceneData)
        }
      } else if (obsSceneData && typeof obsSceneData === 'object') {
        const connection = obsSceneData.obs_id ?? obsSceneData.obsId ?? obsSceneData.connection
        const wrappedData = obsSceneData.data

        if (connection !== undefined) {
          Object.assign(nextByConnection, this.obsSceneDataByConnection ?? {})
          // Keep scene/canvas metadata intact unless the backend explicitly wraps it in `data`.
          add(connection, wrappedData ?? obsSceneData)
        } else if (obsSceneData.connections && typeof obsSceneData.connections === 'object') {
          for (const [name, value] of Object.entries(obsSceneData.connections)) add(name, value)
        } else {
          const entries = Object.entries(obsSceneData)
          const looksLikeConnectionMap = entries.length > 0 && entries.every(([, value]) => Array.isArray(value))

          if (looksLikeConnectionMap) {
            for (const [name, value] of entries) add(name, value)
          } else {
            Object.assign(nextByConnection, this.obsSceneDataByConnection ?? {})
            nextByConnection.default = []
            add('default', obsSceneData)
          }
        }
      } else {
        Object.assign(nextByConnection, this.obsSceneDataByConnection ?? {})
        nextByConnection.default = []
      }

      this.obsSceneDataByConnection = nextByConnection
      this.obsSceneData = nextByConnection.default ?? this.obsSceneData ?? []

      this.$patch(state => {
        state.obsSceneDataByConnection = nextByConnection
        state.obsSceneData = this.obsSceneData
      })
    },
    setTestMode(testMode: boolean) {
      this.testMode = testMode
      this.$patch(state => state.testMode = testMode)
    },
    setVoices(voices: Record<string, string[]>) {
      this.voices = voices
      this.$patch(state => state.voices = voices)
    },
    setMacros(macros: {}) {
      this.macros = macros
      this.$patch(state => state.macros = macros)
    },
    setCommands(commands: {}) {
      this.commands = commands
      this.$patch(state => state.commands = commands)
    },
    setAutoMacros(autoMacros: []) {
      this.autoMacros = autoMacros
      this.$patch(state => state.autoMacros = autoMacros)
    },
    setRotatingScenes(rotatingScenes: {}) {
      this.rotatingScenes = rotatingScenes ?? {}
      this.$patch(state => state.rotatingScenes = this.rotatingScenes)
    },
    setEvents(events: {}) {
      this.events = events ?? {}
      this.$patch(state => state.events = this.events)
    },
    setVariables(variables: {}) {
      this.variables = variables
      this.$patch(state => state.variables = variables)
    },
    setGiveaway(giveaway: {}) {
      this.giveaway = giveaway
      this.$patch(state => state.giveaway = giveaway)
    },
    setYoloboxData(yoloboxData: {}) {
      this.yoloboxData = yoloboxData
      this.$patch(state => state.yoloboxData = yoloboxData)
    },
    setObsAudioDataForConnection(connection: any, audioData: any) {
      const name = String(connection ?? 'default').trim() || 'default'
      const value = audioData ?? {}

      const nextByConnection = {
        ...(this.obsAudioDataByConnection ?? {}),
        [name]: value,
      }

      this.obsAudioDataByConnection = nextByConnection

      // As with scenes, the legacy field remains the default OBS snapshot.
      if (name === 'default') {
        this.obsAudioData = value
      }

      this.$patch(state => {
        state.obsAudioDataByConnection = nextByConnection
        if (name === 'default') state.obsAudioData = value
      })
    },
    setObsAudioData(obsAudioData: any) {
      const nextByConnection: Record<string, any> = {}

      const add = (connection: any, value: any) => {
        const name = String(connection ?? 'default').trim() || 'default'
        nextByConnection[name] = value ?? {}
      }

      if (Array.isArray(obsAudioData)) {
        const grouped: Record<string, any[]> = {}
        for (const entry of obsAudioData) {
          const name = String(entry?.obs_id ?? entry?.obsId ?? entry?.connection ?? 'default').trim() || 'default'
          const value = entry?.audio ?? entry?.inputs ?? entry?.data ?? entry
          grouped[name] = [...(grouped[name] ?? []), value]
        }
        for (const [name, value] of Object.entries(grouped)) add(name, value)
      } else if (obsAudioData && typeof obsAudioData === 'object') {
        const connection = obsAudioData.obs_id ?? obsAudioData.obsId ?? obsAudioData.connection
        const wrappedData = obsAudioData.audio ?? obsAudioData.inputs ?? obsAudioData.data

        if (connection !== undefined && wrappedData !== undefined) {
          Object.assign(nextByConnection, this.obsAudioDataByConnection ?? {})
          add(connection, wrappedData)
        } else if (obsAudioData.connections && typeof obsAudioData.connections === 'object') {
          for (const [name, value] of Object.entries(obsAudioData.connections)) add(name, value)
        } else {
          const entries = Object.entries(obsAudioData)
          const indexedSceneConnections = new Set(Object.keys(this.obsSceneDataByConnection ?? {}))
          const looksLikeConnectionMap = entries.length > 0
            && entries.every(([name, value]) =>
              indexedSceneConnections.has(name)
              && value !== null
              && typeof value === 'object'
            )

          if (looksLikeConnectionMap) {
            for (const [name, value] of entries) add(name, value)
          } else {
            // Legacy payload belongs to the primary/default OBS. Do not erase
            // named secondary indexes when it updates.
            Object.assign(nextByConnection, this.obsAudioDataByConnection ?? {})
            add('default', obsAudioData)
          }
        }
      } else {
        Object.assign(nextByConnection, this.obsAudioDataByConnection ?? {})
        add('default', {})
      }

      this.obsAudioDataByConnection = nextByConnection
      this.obsAudioData = nextByConnection.default ?? this.obsAudioData ?? {}

      this.$patch(state => {
        state.obsAudioDataByConnection = nextByConnection
        state.obsAudioData = this.obsAudioData
      })
    },
    setAssets(assets: any) {
      this.assets = assets
      this.$patch(state => state.assets = assets)
    },
    setWledConfigs(wledConfigs: any) {
      this.wledConfigs = wledConfigs
      this.$patch(state => state.wledConfigs = wledConfigs)
    },
    setMusicData(musicData: any) {
      this.musicData = musicData
      this.$patch(state => state.musicData = musicData)
    },
    setMusicCavaData(musicCavaData: any) {
      if (this.musicCavaData?.raw === musicCavaData?.raw) return
      this.musicCavaData = musicCavaData
    },
    setMusicPlaylist(musicPlaylist: any) {
      this.musicPlaylist = musicPlaylist ?? {
        files: [],
        playlist_length: 0,
        current_index: -1,
        window_start: 0,
        window_end: -1,
      }
      this.$patch(state => state.musicPlaylist = this.musicPlaylist)
    },
    setAudioOutput(audioOutputs: any) {
      this.audioOutputs = audioOutputs
      this.$patch(state => state.audioOutputs = audioOutputs)
    },
    setAudioOutputs(audioOutputs: any) {
      this.audioOutputs = audioOutputs
      this.$patch(state => state.audioOutputs = audioOutputs)
    },
    setAudioPresets(audioPresets: any) {
      this.audioPresets = audioPresets ?? {}
      this.$patch(state => state.audioPresets = this.audioPresets)
    },
    setDynamicData(dynamicData: any) {
      this.dynamicData = dynamicData ?? {}
      this.$patch(state => state.dynamicData = this.dynamicData)
    },
    setStorage(storage: any) {
      this.storage = storage
      this.$patch(state => state.storage = storage)
    },
    setWebcam(webcam: any) {
      this.webcam = webcam
    },
    applyUsersChanged(data: any) {
      this.usersChanged = {
        seq: this.usersChanged.seq + 1,
        changed: Array.isArray(data?.changed) ? data.changed.map(String) : [],
        deleted: Array.isArray(data?.deleted) ? data.deleted.map(String) : [],
        // Everything may have changed (database restore).
        reset: data?.reset === true,
      }
    },
    setCurrencies(currencies: any[]) {
      this.currencies = currencies
    },
    setIntegrations(integrations: any) {
      this.integrations = integrations
      this.$patch(state => state.integrations = integrations)
    },
    setSettings(settings: any) {
      const nextSettings = settings ?? {}

      this.settings = nextSettings
      this.$patch(state => state.settings = nextSettings)

      const categoryLibraryEnabled = nextSettings?.category_library?.enabled
      if (typeof categoryLibraryEnabled === 'boolean') {
        this.categoryLibrary = {
          ...this.categoryLibrary,
          enabled: categoryLibraryEnabled,
        }
        this.$patch(state => state.categoryLibrary = this.categoryLibrary)
      }

      if(typeof nextSettings.language === 'string') {
        setI18nLanguage(nextSettings.language)
      }
    },

    setCategoryLibrary(categoryLibrary: any) {
      const snapshotEnabled = categoryLibrary?.enabled
      const nestedEnabled = categoryLibrary?.settings?.enabled
      const settingsEnabled = this.settings?.category_library?.enabled

      const enabled =
        typeof snapshotEnabled === 'boolean'
          ? snapshotEnabled
          : typeof nestedEnabled === 'boolean'
            ? nestedEnabled
            : typeof settingsEnabled === 'boolean'
              ? settingsEnabled
              : false

      this.categoryLibrary = {
        ...categoryLibrary,
        enabled,
        active_category_id: categoryLibrary?.active_category_id ?? null,
        categories: Array.isArray(categoryLibrary?.categories) ? categoryLibrary.categories : [],
      }
      this.$patch(state => state.categoryLibrary = this.categoryLibrary)
    },

    setUpdateManager(updateManager: any) {
      this.updateManager = updateManager ?? {}
      this.$patch(state => state.updateManager = this.updateManager)
    },

    setRestoreNotification(payload: any) {
      this.restoreNotification = payload ?? null
      this.$patch(state => state.restoreNotification = this.restoreNotification)
    },

    clearRestoreNotification() {
      this.restoreNotification = null
      this.$patch(state => state.restoreNotification = null)
    },

    setReloadUpdate(reloadUpdate: any) {
      this.reloadUpdate = {
        finished: reloadUpdate?.finished === true,
      }
      this.$patch(state => state.reloadUpdate = this.reloadUpdate)
    },

    setSpeedtest(speedtest: any) {
      this.speedtest = {
        running: speedtest?.running === true,
        stage: speedtest?.stage ?? 'idle',
        ping_ms: speedtest?.ping_ms ?? null,
        download_mbps: speedtest?.download_mbps ?? null,
        upload_mbps: speedtest?.upload_mbps ?? null,
        error: speedtest?.error ?? null,
        started_at: speedtest?.started_at ?? null,
        finished_at: speedtest?.finished_at ?? null,
      }

      this.$patch(state => state.speedtest = this.speedtest)
    },
    setStartupComponents(payload: unknown) {
      const rows: unknown[] = Array.isArray(payload) ? payload : []
      this.startupComponents = rows
        .filter((component): component is StartupComponent =>
          typeof component === 'object' && component !== null &&
          'id' in component && typeof component.id === 'string' &&
          'state' in component && startupStates.some(state => state === component.state))
        .sort((a, b) => startupStates.indexOf(a.state) - startupStates.indexOf(b.state))
    },
    async fetchStatus(): Promise<BackendStatus | null> {
      try {
        const response = await fetch('/api/status', {
          cache: 'no-store',
          signal: AbortSignal.timeout(2000)
        })

        if(!response.ok) {
          throw new Error(`Failed to fetch backend status: ${response.status}`)
        }

        const data = (await response.json()).data
        if(typeof data?.ready !== 'boolean') return null

        this.setStartupComponents(data.components)
        this.status = { ready: data.ready, dashboardReady: data.dashboard_ready ?? data.ready }
        return this.status
      } catch (error) {
        console.warn(error)
        return null
      }
    }
  }
})

export type AppStore = ReturnType<typeof useAppStore>
