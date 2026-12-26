<template>
  <v-dialog :model-value="modelValue" max-width="900" scrollable persistent @update:model-value="$emit('update:modelValue', $event)">
    <v-card color="grey-darken-4">
      <v-toolbar flat density="comfortable">
        <v-toolbar-title>{{ card ? $t('dashboard.customCards.editTitle', { name: card.name }) : $t('dashboard.customCards.create') }}</v-toolbar-title>
        <v-btn icon="mdi-close" :aria-label="$t('common.close')" :disabled="busy" @click="close" />
      </v-toolbar>

      <McpEditorNotice v-if="card" kind="dashboard_card" :file="card.file" :name="card.name" />

      <v-card-text>
        <v-alert v-if="error" type="error" color="red-darken-3" density="compact" class="mb-4" :text="error" />

        <div class="dashboard-card-editor__grid">
          <v-text-field v-model="draft.name" :label="$t('dashboard.customCards.name')" variant="outlined" density="comfortable" hide-details autofocus />
          <v-text-field v-model="draft.icon" :label="$t('dashboard.customCards.icon')" :prepend-inner-icon="draft.icon || 'mdi-card-text-outline'" placeholder="mdi-image" variant="outlined" density="comfortable" hide-details />
        </div>

        <v-card v-for="(control, index) in draft.controls" :key="keyOf(control)" color="grey-darken-3" variant="flat" class="mt-4 pa-3">
          <div class="d-flex align-center ga-1 mb-3">
            <v-icon :icon="CONTROL_ICONS[control.type]" class="mr-1" />
            <span class="text-truncate">{{ control.label || control.id || $t(`dashboard.customCards.types.${control.type}`) }}</span>
            <v-spacer />
            <v-btn icon="mdi-arrow-up" size="small" variant="text" :aria-label="$t('dashboard.customCards.moveUp')" :disabled="index === 0" @click="move(index, -1)" />
            <v-btn icon="mdi-arrow-down" size="small" variant="text" :aria-label="$t('dashboard.customCards.moveDown')" :disabled="index === draft.controls.length - 1" @click="move(index, 1)" />
            <v-btn icon="mdi-delete" size="small" variant="text" color="red" :aria-label="$t('common.remove')" @click="draft.controls.splice(index, 1)" />
          </div>

          <div class="dashboard-card-editor__grid">
            <v-select v-model="control.type" :items="typeItems" :label="$t('dashboard.customCards.type')" variant="outlined" density="comfortable" hide-details />
            <v-text-field v-model="control.id" :label="$t('dashboard.customCards.id')" :hint="$t('dashboard.customCards.idHint')" variant="outlined" density="comfortable" />
            <v-text-field v-model="control.label" :label="$t('dashboard.customCards.label')" variant="outlined" density="comfortable" hide-details />
            <v-text-field v-model="control.icon" :label="$t('dashboard.customCards.icon')" :prepend-inner-icon="control.icon || undefined" placeholder="mdi-star" variant="outlined" density="comfortable" hide-details />
            <ColorPickerField :model-value="control.color ?? ''" :label="$t('dashboard.customCards.color')" hide-details @update:model-value="control.color = $event" />
            <v-combobox
              v-if="control.type === 'button'"
              v-model="control.image"
              :items="images"
              :loading="loadingImages"
              :label="$t('dashboard.customCards.image')"
              variant="outlined"
              density="comfortable"
              hide-details
              clearable
            >
              <template v-if="control.image" #prepend-inner>
                <img :src="mediaUrl(store.getRestApi, control.image)" alt="" class="dashboard-card-editor__thumbnail">
              </template>
            </v-combobox>
            <v-combobox
              v-else
              v-model="control.variable"
              :items="variableNames"
              :label="$t('dashboard.customCards.variable')"
              :hint="$t('dashboard.customCards.variableHint')"
              variant="outlined"
              density="comfortable"
              clearable
            />
            <MacroSelect v-if="control.type !== 'value'" :model-value="control.macro ?? ''" :label="$t('dashboard.customCards.macro')" @update:model-value="control.macro = $event" />
            <template v-if="control.type === 'slider'">
              <v-number-input v-model="control.min" :label="$t('dashboard.customCards.min')" :precision="null" control-variant="stacked" variant="outlined" density="comfortable" hide-details />
              <v-number-input v-model="control.max" :label="$t('dashboard.customCards.max')" :precision="null" control-variant="stacked" variant="outlined" density="comfortable" hide-details />
              <v-number-input v-model="control.step" :label="$t('dashboard.customCards.step')" :precision="null" control-variant="stacked" variant="outlined" density="comfortable" hide-details />
            </template>
          </div>

          <template v-if="control.type === 'picker'">
            <div class="text-subtitle-2 mt-3 mb-2">{{ $t('dashboard.customCards.options') }}</div>
            <div v-for="(option, optionIndex) in control.options" :key="keyOf(option)" class="dashboard-card-editor__option mb-3">
              <v-text-field v-model="option.value" :label="$t('dashboard.customCards.value')" variant="outlined" density="compact" hide-details />
              <v-text-field v-model="option.label" :label="$t('dashboard.customCards.label')" variant="outlined" density="compact" hide-details />
              <v-combobox v-model="option.image" :items="images" :loading="loadingImages" :label="$t('dashboard.customCards.image')" variant="outlined" density="compact" hide-details clearable>
                <template v-if="option.image" #prepend-inner>
                  <img :src="mediaUrl(store.getRestApi, option.image)" alt="" class="dashboard-card-editor__thumbnail">
                </template>
              </v-combobox>
              <ColorPickerField :model-value="option.color ?? ''" :label="$t('dashboard.customCards.color')" density="compact" hide-details @update:model-value="option.color = $event" />
              <v-btn icon="mdi-close" size="small" variant="text" :aria-label="$t('common.remove')" @click="control.options?.splice(optionIndex, 1)" />
            </div>
            <v-btn size="small" variant="tonal" prepend-icon="mdi-plus" @click="addOption(control)">{{ $t('dashboard.customCards.addOption') }}</v-btn>
          </template>
        </v-card>

        <v-menu>
          <template #activator="{ props: menu }">
            <v-btn v-bind="menu" class="mt-4" variant="tonal" color="primary" prepend-icon="mdi-plus">{{ $t('dashboard.customCards.addControl') }}</v-btn>
          </template>
          <v-list density="compact">
            <v-list-item v-for="item in typeItems" :key="item.value" :prepend-icon="CONTROL_ICONS[item.value]" :title="item.title" @click="addControl(item.value)" />
          </v-list>
        </v-menu>
      </v-card-text>

      <v-card-actions>
        <template v-if="card">
          <v-btn v-if="!confirmDelete" color="red" variant="text" prepend-icon="mdi-delete" :disabled="busy" @click="confirmDelete = true">{{ $t('common.delete') }}</v-btn>
          <template v-else>
            <span class="text-body-2 ml-2">{{ $t('dashboard.customCards.deleteConfirm') }}</span>
            <v-btn color="red" variant="tonal" :loading="busy" @click="remove">{{ $t('common.delete') }}</v-btn>
            <v-btn variant="text" :disabled="busy" @click="confirmDelete = false">{{ $t('common.cancel') }}</v-btn>
          </template>
        </template>
        <v-spacer />
        <v-btn variant="text" :disabled="busy" @click="close">{{ $t('common.cancel') }}</v-btn>
        <v-btn color="primary" variant="tonal" prepend-icon="mdi-content-save" :loading="busy" :disabled="!draft.name.trim() || draft.controls.length === 0" @click="save">{{ $t('common.save') }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import ColorPickerField from '@/components/inputs/ColorPickerField.vue'
import MacroSelect from '@/components/MacroSelect.vue'
import McpEditorNotice from '@/components/McpEditorNotice.vue'
import {
  cleanCard, CONTROL_ICONS, CONTROL_TYPES, deleteDashboardCard, listImages, mediaUrl, saveDashboardCard,
  type DashboardCard, type DashboardCardDefinition, type DashboardControl, type DashboardControlType,
} from '@/helper/DashboardCards'

/** Mount it with `v-if`: the draft is taken from the card once. Without a card it creates one. */
const props = defineProps<{ modelValue: boolean, card?: DashboardCard }>()
const emit = defineEmits<{ 'update:modelValue': [open: boolean], saved: [file: string] }>()

const { t } = useI18n()
const store = useAppStore()
const draft = ref<DashboardCardDefinition>(copy(props.card))
const busy = ref(false)
const error = ref('')
const confirmDelete = ref(false)
const images = ref<string[]>([])
const loadingImages = ref(false)

const typeItems = computed(() => CONTROL_TYPES.map(value => ({ value, title: t(`dashboard.customCards.types.${value}`) })))
const variableNames = computed(() => Object.keys((store.getVariables as { values?: object }).values ?? {}).filter(name => !name.includes('.')).sort())

function copy(card?: DashboardCard): DashboardCardDefinition {
  if (!card) return { name: '', icon: '', controls: [] }
  const { file: _file, ...definition } = JSON.parse(JSON.stringify(card)) as DashboardCard
  return definition
}

// Ids can be edited, so they cannot tell the rows apart.
const keys = new WeakMap<object, number>()
let nextKey = 0
function keyOf(row: object): number {
  const raw = toRaw(row)
  if (!keys.has(raw)) keys.set(raw, nextKey++)
  return keys.get(raw) as number
}

function addControl(type: DashboardControlType) {
  let number = 1
  while (draft.value.controls.some(control => control.id === `${type}_${number}`)) number++
  draft.value.controls.push({ id: `${type}_${number}`, type, options: [{ value: '' }] })
}

function addOption(control: DashboardControl) {
  control.options = [...control.options ?? [], { value: '' }]
}

function move(index: number, by: number) {
  const [control] = draft.value.controls.splice(index, 1)
  draft.value.controls.splice(index + by, 0, control)
}

const close = () => emit('update:modelValue', false)

async function attempt(work: () => Promise<void>) {
  busy.value = true
  error.value = ''
  try {
    await work()
    close()
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : String(failure)
  } finally {
    busy.value = false
  }
}

const save = () => attempt(async () => {
  const { path } = await saveDashboardCard(props.card?.file ?? '', cleanCard(draft.value))
  emit('saved', path)
})

const remove = () => attempt(async () => { await deleteDashboardCard(props.card?.file ?? '') })

onMounted(async () => {
  loadingImages.value = true
  try {
    images.value = await listImages()
  } catch (failure) {
    // Only suggestions: a path can still be typed.
    console.warn('loading the pictures failed', failure)
  } finally {
    loadingImages.value = false
  }
})
</script>

<style scoped>
.dashboard-card-editor__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  align-items: start;
  gap: 12px;
}

.dashboard-card-editor__option {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  align-items: center;
  gap: 8px;
}

.dashboard-card-editor__thumbnail {
  width: 32px;
  height: 24px;
  border-radius: 4px;
  object-fit: cover;
}

@media (max-width: 700px) {
  .dashboard-card-editor__option {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
