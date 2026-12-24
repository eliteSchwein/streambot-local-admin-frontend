export const MCP_PROFILES = ['read_only', 'standard', 'full_access'] as const
export type McpProfile = typeof MCP_PROFILES[number]

export const MCP_PROFILE_STYLES: Record<McpProfile, { icon: string, color: string }> = {
  read_only: { icon: 'mdi-eye-outline', color: 'info' },
  standard: { icon: 'mdi-pencil-outline', color: 'warning' },
  full_access: { icon: 'mdi-shield-alert-outline', color: 'error' },
}

/** What clients can do (texts in `integrations.ui.mcp.abilities`) and the lowest profile that allows it (`null`: none), like `TOOLS` of the backend. */
const ABILITIES: { key: string, from: McpProfile | null }[] = [
  { key: 'readFiles', from: 'read_only' },
  { key: 'readState', from: 'read_only' },
  { key: 'readUsers', from: 'read_only' },
  { key: 'checkUpdates', from: 'read_only' },
  { key: 'editFiles', from: 'standard' },
  { key: 'deleteFiles', from: 'standard' },
  { key: 'editEvents', from: 'standard' },
  { key: 'editVariables', from: 'standard' },
  { key: 'editUsers', from: 'standard' },
  { key: 'runMacros', from: 'full_access' },
  { key: 'controlMusic', from: 'full_access' },
  { key: 'controlObs', from: 'full_access' },
  { key: 'deleteMoney', from: 'full_access' },
  { key: 'everything', from: 'full_access' },
  { key: 'installUpdates', from: null },
]

/** Every profile includes the ones before it. */
export const abilitiesOf = (profile: McpProfile) => ABILITIES.map(({ key, from }) => ({
  key,
  allowed: from !== null && MCP_PROFILES.indexOf(from) <= MCP_PROFILES.indexOf(profile),
}))
