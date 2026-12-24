/** How to connect an AI client to the MCP server of the bot. */
export interface McpClientSetup {
  /** The file `text` belongs in; without one `text` is a shell command. */
  file?: string
  text: string
  /** Shell command that lists the configured servers. */
  check?: string
}

export interface McpClient {
  id: string
  title: string
  icon: string
  setup: (url: string, token: string) => McpClientSetup
}

const json = (value: unknown) => JSON.stringify(value, null, 2)

/** Syntax as documented by each client in 12-2026. */
export const MCP_CLIENTS: McpClient[] = [
  {
    id: 'claude-code',
    title: 'Claude Code',
    icon: 'mdi-console',
    setup: (url, token) => ({
      text: `claude mcp add --scope user --transport http streambot ${url} --header "Authorization: Bearer ${token}"`,
      check: 'claude mcp list',
    }),
  },
  {
    // `codex mcp add` only takes the name of an environment variable for the token.
    id: 'codex',
    title: 'Codex',
    icon: 'mdi-console',
    setup: (url, token) => ({
      file: '~/.codex/config.toml',
      text: `[mcp_servers.streambot]\nurl = "${url}"\nhttp_headers = { Authorization = "Bearer ${token}" }`,
      check: 'codex mcp list',
    }),
  },
  {
    id: 'gemini-cli',
    title: 'Gemini CLI',
    icon: 'mdi-console',
    setup: (url, token) => ({
      text: `gemini mcp add --scope user --transport http --header "Authorization: Bearer ${token}" streambot ${url}`,
      check: 'gemini mcp list',
    }),
  },
  {
    // OpenCode separates header name and value with `=`.
    id: 'opencode',
    title: 'OpenCode',
    icon: 'mdi-console',
    setup: (url, token) => ({
      text: `opencode mcp add streambot --global --url ${url} --header "Authorization=Bearer ${token}"`,
      check: 'opencode mcp list',
    }),
  },
  {
    id: 'cursor',
    title: 'Cursor',
    icon: 'mdi-application-brackets-outline',
    setup: (url, token) => ({
      file: '~/.cursor/mcp.json',
      text: json({ mcpServers: { streambot: { url, headers: { Authorization: `Bearer ${token}` } } } }),
    }),
  },
  {
    id: 'vscode',
    title: 'VS Code (Copilot)',
    icon: 'mdi-microsoft-visual-studio-code',
    setup: (url, token) => ({
      file: '~/.copilot/mcp-config.json',
      text: json({ mcpServers: { streambot: { type: 'http', url, headers: { Authorization: `Bearer ${token}` }, tools: ['*'] } } }),
    }),
  },
  {
    id: 'other',
    title: '',
    icon: 'mdi-dots-horizontal',
    setup: (url, token) => ({ text: `URL: ${url}\nTransport: Streamable HTTP\nHeader: Authorization: Bearer ${token}` }),
  },
]
