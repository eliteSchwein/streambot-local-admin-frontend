<template>
  <McpRobot
    v-if="latest"
    size="small"
    role="img"
    :active="latest.active"
    :color="activityColor(latest)"
    :title="label"
    :aria-label="label"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { activityColor, activityLabel, activityTarget, mostRelevant, type McpActivity } from '@/helper/McpActivity'

/** The robot for a group of items, without a button: it is used inside of links and buttons. */
const props = defineProps<{ entries: McpActivity[] }>()

const latest = computed(() => mostRelevant(props.entries))
const label = computed(() => latest.value ? [activityTarget(latest.value), activityLabel(latest.value)].filter(Boolean).join(': ') : '')
</script>
