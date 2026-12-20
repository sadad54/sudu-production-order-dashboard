<script setup lang="ts">
import { computed } from 'vue';
import { CircleAlert, CircleCheck, X } from 'lucide-vue-next';
import { useToasts } from '../../composables/useToasts';

/**
 * Where toasts appear (bottom corner). Success messages sit in a polite live region, read out when
 * the screen reader is next idle; errors use role="alert", read out straight away.
 * Both regions are always in the page, because a live region added at the same moment as its
 * message is often not announced.
 */
const { toasts, dismiss } = useToasts();
const successes = computed(() => toasts.value.filter((toast) => toast.kind === 'success'));
const errors = computed(() => toasts.value.filter((toast) => toast.kind === 'error'));
</script>

<template>
  <div class="toasts">
    <div class="toasts__stack">
      <div v-for="toast in errors" :key="toast.id" class="toast toast--error" role="alert">
        <CircleAlert :size="18" aria-hidden="true" />
        <p class="toast__message">{{ toast.message }}</p>
        <button
          type="button"
          class="toast__dismiss"
          aria-label="Dismiss message"
          @click="dismiss(toast.id)"
        >
          <X :size="16" aria-hidden="true" />
        </button>
      </div>
    </div>
    <div class="toasts__stack" aria-live="polite">
      <div v-for="toast in successes" :key="toast.id" class="toast toast--success">
        <CircleCheck :size="18" aria-hidden="true" />
        <p class="toast__message">{{ toast.message }}</p>
        <button
          type="button"
          class="toast__dismiss"
          aria-label="Dismiss message"
          @click="dismiss(toast.id)"
        >
          <X :size="16" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  z-index: 50;
  inset-block-end: var(--space-4);
  inset-inline-end: var(--space-4);
  display: grid;
  gap: var(--space-2);
  width: min(24rem, calc(100vw - 2 * var(--space-4)));
  pointer-events: none;
}
.toasts__stack {
  display: grid;
  gap: var(--space-2);
}
.toast {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--surface-solid);
  box-shadow: var(--shadow-card-hover);
  color: var(--text);
  font-size: var(--text-sm);
  pointer-events: auto;
}
.toast--success {
  border-inline-start: 4px solid var(--brand);
}
.toast--success > svg {
  color: var(--text-accent);
}
.toast--error {
  border-inline-start: 4px solid var(--danger);
}
.toast--error > svg {
  color: var(--danger);
}
.toast__message {
  font-weight: var(--weight-medium);
}
.toast__dismiss {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}
.toast__dismiss:hover {
  background: var(--hover-tint);
  color: var(--text);
}
@media (prefers-reduced-motion: no-preference) {
  .toast {
    animation: toast-in var(--duration-card) var(--ease-out);
  }
}
@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
</style>
