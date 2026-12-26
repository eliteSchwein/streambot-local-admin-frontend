<template>
  <v-card>
    <v-toolbar flat density="compact">
      <v-toolbar-title>
        <div class="d-flex align-center ga-2">
          <v-icon :icon="card.icon || 'mdi-card-text-outline'" />
          <DashboardStartupStatus :state="startupState" :title="card.name" show-title />
        </div>
      </v-toolbar-title>
      <McpMarker kind="dashboard_card" :file="card.file" :name="card.name" />
    </v-toolbar>

    <v-card-text class="d-flex flex-wrap ga-4 pt-3">
      <v-alert v-if="error" type="error" color="red-darken-3" density="compact" closable class="custom-card-control" :text="error" @click:close="error = ''" />

      <div
        v-for="control in card.controls"
        :key="control.id"
        :class="control.type === 'button' && control.image ? 'custom-card-tile' : 'custom-card-control'"
      >
        <button
          v-if="control.type === 'button' && control.image"
          type="button"
          class="custom-card-option custom-card-option--button"
          :style="{ borderColor: control.color }"
          :aria-label="label(control)"
          :aria-busy="running.has(control.id)"
          :disabled="disabled || running.has(control.id)"
          @click="use(control, null)"
        >
          <span class="custom-card-option__preview">
            <img :src="mediaUrl(store.getRestApi, control.image)" alt="" loading="lazy">
          </span>
          <span v-if="control.label || control.icon" class="custom-card-option__label">
            <v-icon v-if="control.icon" :icon="control.icon" size="18" />
            {{ control.label }}
          </span>
          <v-progress-circular v-if="running.has(control.id)" class="custom-card-option__progress" indeterminate size="32" />
        </button>

        <v-btn
          v-else-if="control.type === 'button'"
          block
          variant="tonal"
          :color="control.color || 'primary'"
          :prepend-icon="control.icon"
          :loading="running.has(control.id)"
          :disabled="disabled"
          @click="use(control, null)"
        >
          {{ label(control) }}
        </v-btn>

        <v-switch
          v-else-if="control.type === 'switch'"
          :model-value="current(control) === true"
          :label="label(control)"
          :color="control.color || 'primary'"
          :disabled="disabled || running.has(control.id)"
          density="compact"
          hide-details
          @update:model-value="use(control, $event === true)"
        />

        <template v-else>
          <div class="d-flex align-center ga-2 mb-1 text-body-2">
            <v-icon v-if="control.icon" :icon="control.icon" :color="control.color" size="18" />
            <span :id="labelId(control)" class="text-truncate">{{ label(control) }}</span>
            <v-spacer />
            <v-progress-circular v-if="running.has(control.id)" indeterminate size="16" width="2" />
            <strong v-if="control.type === 'value' || control.type === 'slider'" class="text-truncate">{{ display(control) }}</strong>
          </div>

          <div v-if="control.type === 'picker'" class="custom-card-options" role="group" :aria-labelledby="labelId(control)">
            <button
              v-for="option in control.options"
              :key="option.value"
              type="button"
              class="custom-card-option"
              :class="{ 'custom-card-option--active': current(control) === option.value }"
              :aria-pressed="current(control) === option.value"
              :disabled="disabled || running.has(control.id)"
              @click="use(control, option.value)"
            >
              <span v-if="option.image || option.color" class="custom-card-option__preview" :style="{ backgroundColor: option.color }">
                <img v-if="option.image" :src="mediaUrl(store.getRestApi, option.image)" alt="" loading="lazy">
              </span>
              <span class="custom-card-option__label">{{ option.label || option.value }}</span>
            </button>
          </div>

          <v-slider
            v-else-if="control.type === 'slider'"
            :model-value="Number(drafts[control.id] ?? current(control) ?? control.min ?? 0)"
            :min="control.min ?? 0"
            :max="control.max ?? 100"
            :step="control.step ?? 1"
            :color="control.color || 'primary'"
            :disabled="disabled"
            :aria-labelledby="labelId(control)"
            hide-details
            @update:model-value="drafts[control.id] = $event"
            @end="use(control, $event)"
            @keyup="useDraft(control)"
          />

          <form v-else-if="control.type === 'text' || control.type === 'color'" class="d-flex align-start ga-2" @submit.prevent="useDraft(control)">
            <ColorPickerField
              v-if="control.type === 'color'"
              class="flex-grow-1"
              :model-value="draftText(control)"
              :disabled="disabled"
              :label="label(control)"
              density="compact"
              hide-details
              @update:model-value="drafts[control.id] = $event"
            />
            <v-text-field
              v-else
              :model-value="draftText(control)"
              :disabled="disabled"
              :aria-labelledby="labelId(control)"
              maxlength="2000"
              variant="outlined"
              density="compact"
              hide-details
              @update:model-value="drafts[control.id] = $event"
            />
            <v-btn
              type="submit"
              icon="mdi-check"
              size="small"
              variant="tonal"
              color="primary"
              :aria-label="$t('dashboard.customCards.apply')"
              :disabled="disabled || running.has(control.id) || drafts[control.id] === undefined"
            />
          </form>
        </template>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAppStore } from '@/stores/app'
import DashboardStartupStatus from '@/components/cards/DashboardStartupStatus.vue'
import ColorPickerField from '@/components/inputs/ColorPickerField.vue'
import McpMarker from '@/components/McpMarker.vue'
import { mediaUrl, runDashboardControl, type DashboardCard, type DashboardControl, type DashboardControlValue } from '@/helper/DashboardCards'

const props = defineProps<{ card: DashboardCard, startupState?: string }>()

const store = useAppStore()
const disabled = computed(() => Boolean(props.startupState))
const running = ref(new Set<string>())
/** What is typed or dragged but not applied yet, by control. */
const drafts = ref<Record<string, DashboardControlValue | undefined>>({})
const error = ref('')

const label = (control: DashboardControl) => control.label || control.id
const labelId = (control: DashboardControl) => `custom-card-${props.card.file}-${control.id}`.replace(/[^\w-]/g, '_')

function current(control: DashboardControl): unknown {
  const values = (store.getVariables as { values?: Record<string, unknown> }).values
  return control.variable ? values?.[control.variable] : undefined
}

function display(control: DashboardControl): string {
  const value = drafts.value[control.id] ?? current(control)
  if (value === undefined || value === null) return '–'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

const draftText = (control: DashboardControl) => String(drafts.value[control.id] ?? current(control) ?? '')

async function use(control: DashboardControl, value: DashboardControlValue) {
  if (disabled.value || running.value.has(control.id)) return
  running.value.add(control.id)
  error.value = ''
  try {
    await runDashboardControl(props.card.file, control.id, value)
    // A newer draft stays. Without a variable nothing else remembers the value.
    if (control.variable && drafts.value[control.id] === value) delete drafts.value[control.id]
  } catch (failure) {
    delete drafts.value[control.id]
    error.value = `${label(control)}: ${failure instanceof Error ? failure.message : String(failure)}`
  } finally {
    running.value.delete(control.id)
  }
}

function useDraft(control: DashboardControl) {
  const draft = drafts.value[control.id]
  if (draft !== undefined && draft !== current(control)) void use(control, draft)
}
</script>

<style scoped>
.custom-card-control {
  flex: 1 1 100%;
  min-width: 0;
}

/* Buttons with a picture that follow each other share a row. */
.custom-card-tile {
  flex: 0 1 160px;
  min-width: 96px;
}

.custom-card-options {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 8px;
}

.custom-card-option {
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  border: 2px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  background: rgba(var(--v-theme-grey-darken-4), .72);
  cursor: pointer;
}

.custom-card-option--button {
  position: relative;
  width: 100%;
}


.custom-card-option__progress {
  position: absolute;
  inset: 0;
  margin: auto;
}

.custom-card-option:disabled {
  cursor: default;
  opacity: .6;
}

.custom-card-option:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.custom-card-option--active {
  border-color: rgb(var(--v-theme-primary));
}

.custom-card-option__preview {
  width: 100%;
  aspect-ratio: 16 / 9;
}

.custom-card-option__preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.custom-card-option__label {
  padding: 6px;
  overflow-wrap: anywhere;
  font-size: .8rem;
}
</style>
