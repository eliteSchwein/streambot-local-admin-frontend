<template>
  <v-icon icon="mdi-robot-outline" :class="{ 'mcp-robot--active': active }" />
</template>

<script setup lang="ts">
/** The sign for MCP clients. It pulses while one is at work. */
defineProps<{ active: boolean }>()
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .mcp-robot--active {
    animation: mcp-robot-pulse 0.8s ease-in-out infinite alternate;
  }
}

@keyframes mcp-robot-pulse {
  to {
    opacity: 0.3;
  }
}
</style>
