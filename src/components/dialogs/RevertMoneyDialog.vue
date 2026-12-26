<template>
  <v-dialog :model-value="modelValue" max-width="520" @update:model-value="$emit('update:modelValue', $event)">
    <v-card color="grey-darken-4">
      <v-card-title>{{ $t('interactionLog.revert') }}</v-card-title>
      <v-card-text>
        <p class="mb-3">{{ $t('interactionLog.revertDescription') }}</p>
        <div v-for="change in changes" :key="change.id" class="d-flex ga-2 mb-1">
          <span class="text-truncate">{{ change.display_name || change.login || change.user_id }}</span>
          <v-spacer />
          <strong :class="change.delta < 0 ? 'text-success' : 'text-error'">{{ signed(-change.delta) }} {{ change.currency_name }}</strong>
        </div>
        <v-alert v-if="shortage" type="warning" variant="tonal" density="compact" class="mt-4">
          {{ $t(shortage.available > 0 ? 'interactionLog.shortage' : 'interactionLog.nothingLeft', {
            user: shortage.user_name, available: format(shortage.available), needed: format(shortage.needed), currency: shortage.currency_name,
          }) }}
        </v-alert>
        <v-alert v-if="error" type="error" color="red-darken-3" density="compact" class="mt-4" :text="error" />
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" :disabled="busy" @click="$emit('update:modelValue', false)">{{ $t('common.cancel') }}</v-btn>
        <v-btn v-if="!shortage" color="primary" variant="tonal" prepend-icon="mdi-undo" :loading="busy" @click="revert(false)">{{ $t('interactionLog.revert') }}</v-btn>
        <v-btn v-else-if="shortage.available > 0" color="warning" variant="tonal" prepend-icon="mdi-undo" :loading="busy" @click="revert(true)">
          {{ $t('interactionLog.takeRest', { available: format(shortage.available), currency: shortage.currency_name }) }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { revertMoneyChange, type MoneyChange, type RevertResult } from '@/helper/InteractionLog'

/** Mount it with `v-if`: it asks about one revert. `changes` are taken back together. */
const props = defineProps<{ modelValue: boolean, changes: MoneyChange[] }>()
const emit = defineEmits<{ 'update:modelValue': [open: boolean], reverted: [] }>()

const { locale } = useI18n()
const busy = ref(false)
const error = ref('')
const shortage = ref<Extract<RevertResult, { status: 'insufficient_funds' }>>()

const format = (value: number) => value.toLocaleString(locale.value)
const signed = (value: number) => value.toLocaleString(locale.value, { signDisplay: 'exceptZero' })

async function revert(partial: boolean) {
  const [change] = props.changes
  if (!change || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const result = await revertMoneyChange(change.id, partial)
    if (result.status === 'insufficient_funds') {
      shortage.value = result
    } else {
      emit('reverted')
      emit('update:modelValue', false)
    }
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : String(failure)
  } finally {
    busy.value = false
  }
}
</script>
