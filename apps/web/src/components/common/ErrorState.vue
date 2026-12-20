<script setup lang="ts">
import { CircleAlert, RefreshCw } from 'lucide-vue-next';
import AppButton from './AppButton.vue';

/** Shown when something failed to load: the reason in plain words and a way to try again. */
defineProps<{ title?: string; message: string }>();
const emit = defineEmits<{ retry: [] }>();
</script>

<template>
  <div class="error-state" role="alert">
    <span class="error-state__icon" aria-hidden="true"><CircleAlert :size="28" /></span>
    <h2 class="error-state__title">{{ title ?? "Couldn't load orders" }}</h2>
    <p class="error-state__message">{{ message }}</p>
    <AppButton variant="ink" @click="emit('retry')">
      <RefreshCw :size="16" aria-hidden="true" />
      Try again
    </AppButton>
  </div>
</template>

<style scoped>
.error-state {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-4);
  text-align: center;
}
.error-state__icon {
  display: inline-grid;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  margin-block-end: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--danger-bg);
  color: var(--danger);
}
.error-state__title {
  font-size: var(--text-lg);
}
.error-state__message {
  max-width: 28rem;
  margin-block-end: var(--space-3);
  color: var(--text-muted);
}
</style>
