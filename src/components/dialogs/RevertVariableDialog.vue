<template>
  <v-dialog :model-value="true" max-width="520" @update:model-value="$emit('close')">
    <v-card color="grey-darken-4">
      <v-card-title>{{ $t('interactionLog.revert') }}</v-card-title>
      <v-card-text>
        <p class="mb-3">{{ $t(change.old_value === null ? 'interactionLog.revertVariableDelete' : 'interactionLog.revertVariableDescription') }}</p>
        <strong>{{ change.key }}</strong>
        <div class="revert-value">{{ variableText(change.old_value, $t('interactionLog.unset')) }}</div>
        <v-alert v-if="changed" type="warning" variant="tonal" density="compact" class="mt-4">
          <div>{{ $t('interactionLog.variableChanged') }}</div>
          <div class="revert-value">{{ variableText(changed.current, $t('interactionLog.unset')) }}</div>
        </v-alert>
        <v-alert v-if="error" type="error" color="red-darken-3" density="compact" class="mt-4" :text="error" />
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" :disabled="busy" @click="$emit('close')">{{ $t('common.cancel') }}</v-btn>
        <v-btn :color="changed ? 'warning' : 'primary'" variant="tonal" prepend-icon="mdi-undo" :loading="busy" @click="revert">
          {{ $t(changed ? 'interactionLog.overwrite' : 'interactionLog.revert') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { revertVariableChange, variableText, type VariableChange, type VariableRevertResult } from '@/helper/InteractionLog'

/** Mount it with `v-if`: it asks about one revert. `index` is the place of the change in its entry. */
const props = defineProps<{ entry: string, index: number, change: VariableChange }>()
const emit = defineEmits<{ close: [], reverted: [] }>()

const busy = ref(false)
const error = ref('')
/** Set when the bot refused because the variable has another value by now. */
const changed = ref<Extract<VariableRevertResult, { status: 'changed' }>>()

async function revert() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const result = await revertVariableChange(props.entry, props.index, changed.value !== undefined)
    if (result.status === 'changed') {
      changed.value = result
    } else {
      emit('reverted')
      emit('close')
    }
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : String(failure)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.revert-value {
  max-height: 160px;
  overflow: auto;
  overflow-wrap: anywhere;
}
</style>
