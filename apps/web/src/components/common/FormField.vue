<script setup lang="ts">
import { CircleAlert } from 'lucide-vue-next';
import { computed } from 'vue';

/**
 * Label, optional hint and error for one input, wired for assistive tech: the slot receives
 * the id, aria-invalid and aria-describedby to bind onto its control.
 */
const props = defineProps<{ id: string; label: string; error?: string; hint?: string }>();

const hintId = computed(() => `${props.id}-hint`);
const errorId = computed(() => `${props.id}-error`);
const controlAttrs = computed(() => ({
  id: props.id,
  class: 'field__control',
  'aria-invalid': props.error ? ('true' as const) : undefined,
  'aria-describedby':
    [props.hint && hintId.value, props.error && errorId.value].filter(Boolean).join(' ') ||
    undefined,
}));
</script>

<template>
  <div class="field" :class="{ 'field--invalid': error }">
    <label :for="id" class="field__label">{{ label }}</label>
    <p v-if="hint" :id="hintId" class="field__hint">{{ hint }}</p>
    <slot :attrs="controlAttrs" />
    <p v-if="error" :id="errorId" class="field__error">
      <CircleAlert :size="16" aria-hidden="true" />
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  gap: var(--space-1);
}

.field__label {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}

.field__hint {
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.field__error {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--danger);
}

.field :slotted(.field__control) {
  width: 100%;
  min-height: var(--touch-target);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--border-input);
  border-radius: var(--radius-input);
  background: var(--surface-solid);
  transition:
    border-color var(--duration-base),
    box-shadow var(--duration-base);
}

.field :slotted(.field__control:hover) {
  border-color: var(--text-accent);
}

.field :slotted(.field__control:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
  border-color: var(--focus-ring);
}

.field--invalid :slotted(.field__control) {
  border-color: var(--danger);
  border-width: 2px;
}
</style>
