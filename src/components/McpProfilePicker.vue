<template>
  <div>
    <fieldset class="mcp-profiles">
      <legend class="text-subtitle-2 mb-2">{{ $t('integrations.ui.mcp.profile') }}</legend>
      <label
        v-for="profile in MCP_PROFILES"
        :key="profile"
        class="mcp-profile pa-3 rounded text-body-2"
        :class="{ 'mcp-profile--selected': profile === selected }"
      >
        <input v-model="selected" class="mcp-profile__input" type="radio" :name="group" :value="profile">
        <v-icon :icon="MCP_PROFILE_STYLES[profile].icon" :color="MCP_PROFILE_STYLES[profile].color" />
        <span>{{ $t(`integrations.ui.mcp.profiles.${profile}`) }}</span>
      </label>
    </fieldset>

    <div class="mcp-abilities pa-3 mt-2 rounded" aria-live="polite">
      <ul>
        <li
          v-for="ability in abilitiesOf(selected)"
          :key="ability.key"
          class="text-body-2"
          :class="{ 'text-disabled': !ability.allowed }"
        >
          <v-icon
            :icon="ability.allowed ? 'mdi-check' : 'mdi-close'"
            :color="ability.allowed ? 'success' : undefined"
            size="small"
            role="img"
            :aria-label="$t(ability.allowed ? 'integrations.ui.mcp.allowed' : 'integrations.ui.mcp.notAllowed')"
          />
          <span>{{ $t(`integrations.ui.mcp.abilities.${ability.key}`) }}</span>
        </li>
      </ul>
      <p class="text-caption text-medium-emphasis mt-2">{{ $t(`integrations.ui.mcp.profileNotes.${selected}`) }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { MCP_PROFILE_STYLES, MCP_PROFILES, abilitiesOf, type McpProfile } from '@/helper/McpProfiles'

/** Chooses a profile and shows what each one allows. */
const selected = defineModel<McpProfile>({ required: true })
const group = useId()
</script>

<style scoped>
.mcp-profiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.mcp-profile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
  border: 1px solid rgba(255, 255, 255, 0.15);
  cursor: pointer;
}

.mcp-profile--selected {
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.15);
}

.mcp-profile:focus-within {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

/* Hidden, but still there for the keyboard and screen readers. */
.mcp-profile__input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.mcp-abilities {
  background: rgba(0, 0, 0, 0.25);
}

.mcp-abilities ul {
  padding: 0;
  list-style: none;
}

.mcp-abilities li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 4px;
}
</style>
