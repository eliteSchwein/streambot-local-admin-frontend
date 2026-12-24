<template>
  <v-menu v-if="entries.length" location="bottom end" :close-on-content-click="false">
    <template #activator="{ props }">
      <v-btn v-bind="props" class="mr-1" color="grey-darken-4" variant="flat" :title="title" :aria-label="title">
        <McpRobot :active="active" :color="active ? 'warning' : 'info'" />
        <p class="ml-2 ubuntu-mono text-info">{{ clients.length }}</p>
      </v-btn>
    </template>
    <v-list density="compact" min-width="320" max-height="420">
      <v-list-subheader>{{ $t('mcpActivity.title') }}</v-list-subheader>
      <v-list-item
        v-for="entry in entries"
        :key="entry.id"
        :title="activityTarget(entry) ?? entry.tool"
        :subtitle="activityLabel(entry)"
      >
        <template #prepend>
          <v-icon :icon="activityIcon(entry)" :color="activityColor(entry)" />
        </template>
        <template v-if="entry.kind" #append>
          <v-chip size="x-small" variant="tonal">{{ $t(`mcpActivity.kinds.${entry.kind}`) }}</v-chip>
        </template>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import { activityColor, activityIcon, activityLabel, activityTarget } from '@/helper/McpActivity'

const { t } = useI18n()
const store = useAppStore()
const entries = computed(() => store.mcpActivity)
const clients = computed(() => [...new Set(entries.value.map(entry => entry.client))])
const active = computed(() => entries.value.some(entry => entry.active))
const title = computed(() => `${t('mcpActivity.title')}: ${clients.value.join(', ')}`)
</script>
