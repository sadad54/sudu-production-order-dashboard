<script setup lang="ts">
import { Monitor, Moon, Sun } from 'lucide-vue-next';
import { useTheme, type ThemePreference } from '../../composables/useTheme';

const { theme, setTheme } = useTheme();

const options: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'system', label: 'Use system theme', icon: Monitor },
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'dark', label: 'Dark theme', icon: Moon },
];
</script>

<template>
  <div class="theme-toggle" role="group" aria-label="Colour theme">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="theme-toggle__option"
      :aria-pressed="theme === option.value"
      :aria-label="option.label"
      :title="option.label"
      @click="setTheme(option.value)"
    >
      <component :is="option.icon" :size="18" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.theme-toggle {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--surface);
}

.theme-toggle__option {
  display: grid;
  place-items: center;
  width: var(--touch-target);
  height: var(--touch-target);
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition:
    background-color var(--duration-base),
    color var(--duration-base);
}

.theme-toggle__option:hover {
  background: var(--hover-tint);
  color: var(--text);
}

.theme-toggle__option[aria-pressed='true'] {
  background: var(--brand-neon);
  color: var(--on-brand);
}
</style>
