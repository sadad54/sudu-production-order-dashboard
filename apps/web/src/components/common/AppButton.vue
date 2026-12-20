<script setup lang="ts">
import { LoaderCircle } from 'lucide-vue-next';

/**
 * The one button component, styled after sudu.ai:
 * primary = neon pill with glow, secondary = emerald, ink = near-black, ghost = text only.
 */
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ink' | 'ghost';
    type?: 'button' | 'submit';
    loading?: boolean;
    /** Replaces the label while loading, e.g. "Signing in…". */
    loadingLabel?: string;
    disabled?: boolean;
    block?: boolean;
  }>(),
  {
    variant: 'primary',
    type: 'button',
    loading: false,
    loadingLabel: undefined,
    disabled: false,
    block: false,
  },
);
</script>

<template>
  <button
    :type="type"
    class="btn"
    :class="[`btn--${variant}`, { 'btn--block': block }]"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <LoaderCircle v-if="loading" class="btn__spinner" :size="18" aria-hidden="true" />
    <template v-if="loading && loadingLabel">{{ loadingLabel }}</template>
    <slot v-else />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--touch-target);
  padding: var(--space-2) var(--space-5);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--duration-slow) var(--ease-out),
    box-shadow var(--duration-slow) var(--ease-out),
    transform var(--duration-slow) var(--ease-out),
    color var(--duration-base);
}

.btn:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}

.btn--block {
  width: 100%;
}

.btn--primary {
  background: var(--brand-neon);
  color: var(--on-brand);
  box-shadow: var(--shadow-glow);
}
.btn--primary:hover:not(:disabled) {
  background: var(--brand-neon-hover);
}

.btn--secondary {
  background: var(--brand);
  color: var(--on-brand);
  box-shadow: var(--shadow-raised);
}
.btn--secondary:hover:not(:disabled) {
  background: var(--brand-hover);
  box-shadow: var(--shadow-raised-hover);
}

.btn--ink {
  background: var(--ink);
  /* A faint edge keeps the button visible on the near-black dark theme background. */
  border-color: color-mix(in srgb, var(--on-ink) 18%, transparent);
  color: var(--on-ink);
  box-shadow: var(--shadow-raised);
}
.btn--ink:hover:not(:disabled) {
  background: var(--ink-hover);
}

.btn--ghost {
  background: transparent;
  color: var(--text);
  font-weight: var(--weight-semibold);
}
.btn--ghost:hover:not(:disabled) {
  background: var(--hover-tint);
}

/* The sudu.ai press feel: grow slightly on hover, settle when pressed. Motion-safe only. */
@media (prefers-reduced-motion: no-preference) {
  .btn--primary:hover:not(:disabled),
  .btn--secondary:hover:not(:disabled) {
    transform: scale(1.02);
  }
  .btn:active:not(:disabled) {
    transform: scale(0.98);
  }
  .btn__spinner {
    animation: spin 0.9s linear infinite;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
