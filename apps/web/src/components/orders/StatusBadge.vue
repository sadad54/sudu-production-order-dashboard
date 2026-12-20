<script setup lang="ts">
import { computed } from 'vue';
import type { OrderStatus } from '@sudu/shared';
import { STATUS_DISPLAY } from './order-display';

/** A status pill: icon and text together, so the status never depends on colour alone. */
const props = defineProps<{ status: OrderStatus }>();
const display = computed(() => STATUS_DISPLAY[props.status]);
</script>

<template>
  <span class="status" :class="`status--${display.tone}`">
    <component :is="display.icon" :size="14" aria-hidden="true" />
    {{ status }}
  </span>
</template>

<style scoped>
.status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
}
.status--pending {
  background: var(--status-pending-bg);
  color: var(--status-pending-fg);
}
.status--progress {
  background: var(--status-progress-bg);
  color: var(--status-progress-fg);
}
.status--done {
  background: var(--status-done-bg);
  color: var(--status-done-fg);
}
</style>
