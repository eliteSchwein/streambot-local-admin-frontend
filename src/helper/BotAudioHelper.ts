/** The sound between this bot and another one, as its card on the audio page shows it. */
export interface BotAudioRoute {
  /** Identifier of the output that sends to the bot. */
  key: string
  name: string
  online: boolean
  problem: string
  volume: number
  muted: boolean
  /** `linkVolume` is `null` unless the channel has a volume per link. */
  channels: { key: string, linked: boolean, linkVolume: number | null }[]
  /** `null` until the bot has sent sound once. */
  incoming: {
    key: string
    volume: number
    muted: boolean
    outputs: { key: string, label: string, linked: boolean, saving: boolean }[]
  } | null
}

const OUTPUT_PREFIX = 'streambot_to_'

/** The channel with the sound of the bot behind an output: the backend names both after the same id. */
export const incomingChannelKey = (output: string) => `bot_${output.slice(OUTPUT_PREFIX.length)}`
