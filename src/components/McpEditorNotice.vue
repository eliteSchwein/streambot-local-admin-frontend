<template>
  <v-alert
    v-if="changed"
    type="warning"
    variant="tonal"
    density="compact"
    class="mcp-editor-notice ma-3"
    closable
    :text="$t(changed.action === 'delete' ? 'mcpActivity.deletedWhileOpen' : 'mcpActivity.changedWhileOpen', { client: changed.client, time: activityTime(changed) })"
    @click:close="dismiss"
  />
  <v-alert
    v-else-if="editing"
    type="info"
    variant="tonal"
    density="compact"
    class="mcp-editor-notice ma-3"
    :text="activityLabel(editing)"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAppStore } from '@/stores/app'
import { activityLabel, activityTime, concerns, type McpActivity } from '@/helper/McpActivity'

/** Tells in an open editor that an MCP client edits the same file. Editors do not reload by themselves. */
const props = defineProps<{ kind: string, file?: string, name?: string }>()

const store = useAppStore()
const isChange = (entry: McpActivity) => entry.action === 'change' || entry.action === 'delete'
const isDone = (entry: McpActivity) => isChange(entry) && entry.state === 'done'
const doneIds = () => new Set(store.mcpActivity.filter(isDone).map(entry => entry.id))
/** Changes the editor already had when it was opened, or that were dismissed. */
const known = ref(doneIds())
const entries = computed(() => store.mcpActivity.filter(entry => isChange(entry) && concerns(entry, props.kind, props.file, props.name)))
const changed = computed(() => entries.value.find(entry => isDone(entry) && !known.value.has(entry.id)))
const editing = computed(() => entries.value.find(entry => entry.active))

function dismiss() {
  known.value = doneIds()
}
</script>

<style scoped>
/* An alert starts at no height in the column of a dialog. */
.mcp-editor-notice {
  flex: none;
}
</style>
