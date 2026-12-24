<template>
  <McpSign class="navigation-mcp-marker" :entries="entries" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '@/stores/app'
import type { McpActivity } from '@/helper/McpActivity'

/** Marks a page while MCP clients work, or lately worked, on its items; with `whole` only when it was the page as a whole. */
const props = defineProps<{ kind: string, whole?: boolean }>()

const store = useAppStore()
/** The events page also has the macros and assets that are named like an event. */
const isEventFile = (path: string) => /(^|\/)event_[^/]*$/.test(path) || Object.entries(store.macros as Record<string, any>)
  .some(([name, macro]) => name.startsWith('event_') && (name === path || macro?.file === path))
const concernsEvents = (entry: McpActivity) => entry.kind === 'events' ||
  ((entry.kind === 'macro' || entry.kind === 'assets') && isEventFile(entry.path ?? ''))
const entries = computed(() => store.mcpActivity.filter(entry =>
  (props.kind === 'events' ? concernsEvents(entry) : entry.kind === props.kind) && !(props.whole && entry.path)))
</script>
