<template>
  <MacroTaskAccordionTemplate
    class="macro-bot2bot-alert-task-accordion"
    :item="item"
    :index="index"
    icon="mdi-bell-ring"
    :title="$t('macro.presets.bot2bot.alert')"
    :detail="data.message || data.asset || ''"
    export-prefix="macro_bot2bot_alert"
    @remove="$emit('remove')"
    @move-up="$emit('move-up')"
    @move-down="$emit('move-down')"
  >
    <v-row density="comfortable">
      <v-col cols="12">
        <Bot2BotTargetSelect v-model="data.to" />
      </v-col>

      <v-col cols="12" md="6">
        <v-text-field
          v-model="data.message"
          :label="$t('macro.core.alert.message')"
          density="comfortable"
          variant="outlined"
          hide-details="auto"
        />
      </v-col>

      <v-col cols="12" md="6">
        <v-combobox
          :model-value="data.asset"
          :items="assetNames"
          :label="$t('macro.core.alert.asset')"
          :hint="$t('macro.bot2bot.assetHint')"
          persistent-hint
          clearable
          prepend-inner-icon="mdi-palette"
          density="comfortable"
          variant="outlined"
          @update:model-value="data.asset = String($event ?? '')"
        />
      </v-col>

      <v-col cols="12" md="3">
        <v-switch
          v-model="data.speak"
          :label="$t('macro.core.alert.speak')"
          density="comfortable"
          color="primary"
          hide-details
        />
      </v-col>

      <v-col v-if="data.speak" cols="12" md="5">
        <v-select
          :model-value="voiceValue"
          :items="voiceItems"
          :label="$t('macro.function.fields.locale')"
          density="comfortable"
          variant="outlined"
          hide-details
          @update:model-value="setVoice"
        />
      </v-col>

      <v-col v-if="!data.asset" cols="12" md="4">
        <v-text-field
          :model-value="data.duration"
          :label="$t('macro.bot2bot.duration')"
          inputmode="decimal"
          density="comfortable"
          variant="outlined"
          hide-details="auto"
          @update:model-value="setDuration"
        />
      </v-col>

      <v-col cols="12">
        <v-alert
          v-if="!data.message && !data.asset"
          type="warning"
          variant="tonal"
          density="compact"
          class="mb-2"
          :text="$t('macro.bot2bot.alertEmpty')"
        />
        <v-alert type="info" variant="tonal" density="compact" :text="$t('macro.bot2bot.alertHint')" />
      </v-col>
    </v-row>
  </MacroTaskAccordionTemplate>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '@/stores/app'
import MacroTaskAccordionTemplate from '../MacroTaskAccordionTemplate.vue'
import Bot2BotTargetSelect from './Bot2BotTargetSelect.vue'
import { bot2botTaskData } from './task'

const props = defineProps<{ item: { task: Record<string, unknown> }, index: number }>()
defineEmits<{ remove: [], 'move-up': [], 'move-down': [] }>()

const store = useAppStore()
const data = computed(() => bot2botTaskData(props.item, 'alert'))

/** Assets of this bot, as suggestions: the name is looked up on the other one. */
const assetNames = computed(() => {
  // The store holds either the asset map or the whole assets_list reply.
  const assets: Record<string, unknown> = store.getAssets ?? {}
  const map = assets.assets && typeof assets.assets === 'object' && !Array.isArray(assets.assets) ? assets.assets : assets
  return Array.isArray((map as Record<string, unknown>).assets) ? [] : Object.keys(map).sort((a, b) => a.localeCompare(b))
})

const voiceItems = computed(() => {
  const voices: Record<string, string | string[]> = (store.getSettings as { tts?: { voices?: Record<string, string | string[]> } })?.tts?.voices ?? {}
  return Object.entries(voices)
    .flatMap(([locale, list]) => (Array.isArray(list) ? list : [list])
      .filter(Boolean)
      .map(voice => ({ title: `${locale} · ${voice}`, value: `${locale}::${voice}` })))
    .sort((a, b) => a.title.localeCompare(b.title))
})

const voiceValue = computed(() => data.value.locale && data.value.voice ? `${data.value.locale}::${data.value.voice}` : undefined)

function setVoice(value: string | null | undefined) {
  if (!value) {
    delete data.value.locale
    delete data.value.voice
    return
  }
  const [locale, ...voice] = value.split('::')
  data.value.locale = locale
  data.value.voice = voice.join('::')
}

/** Seconds; templates and unfinished numbers like `1.` stay text. */
function setDuration(value: string | null) {
  const text = String(value ?? '').trim()
  if (!text) delete data.value.duration
  else data.value.duration = String(Number(text)) === text ? Number(text) : text
}
</script>
