<template>
  <v-tooltip v-if="latest" location="top" open-on-click>
    <template #activator="{ props: tooltip }">
      <v-btn
        v-bind="tooltip"
        class="mcp-marker"
        icon
        size="x-small"
        density="comfortable"
        variant="tonal"
        :color="activityColor(latest)"
        :aria-label="activityLabel(latest)"
        @click.stop
      >
        <McpRobot :active="latest.active" />
      </v-btn>
    </template>
    <div v-for="entry in entries.slice(0, 5)" :key="entry.id">{{ activityLabel(entry) }}</div>
  </v-tooltip>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { activityColor, activityLabel, concerns, mostRelevant, type McpActivity } from '@/helper/McpActivity'

/** Marks an item that an MCP client read, changed or ran lately: by kind, file and name, or by its own rule. */
const props = defineProps<{ kind?: string, file?: string, name?: string, matches?: (entry: McpActivity) => boolean }>()

const store = useAppStore()
const entries = computed(() => store.mcpActivity.filter(entry =>
  props.matches ? props.matches(entry) : props.kind !== undefined && concerns(entry, props.kind, props.file, props.name)))
const latest = computed(() => mostRelevant(entries.value))
</script>

<style scoped>
.mcp-marker {
  flex: none;
}
</style>
