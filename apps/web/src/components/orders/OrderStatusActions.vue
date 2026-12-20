<script setup lang="ts">
import { computed, ref, type Component } from 'vue';
import { Check, Play, Undo2 } from 'lucide-vue-next';
import { allowedTransitions, type OrderDto, type OrderStatus } from '@sudu/shared';
import AppButton from '../common/AppButton.vue';
import ConfirmDialog from '../common/ConfirmDialog.vue';

/**
 * The status buttons for one order. Which buttons exist comes from the shared transition table,
 * so the UI can never offer a move the API would refuse. Completing is final, so it asks first.
 */
const props = defineProps<{ order: OrderDto; busy: boolean }>();
const emit = defineEmits<{ change: [next: OrderStatus] }>();

const ACTION_BY_TARGET: Record<
  OrderStatus,
  { label: string; icon: Component; variant: 'secondary' | 'ink' | 'ghost'; confirm: boolean }
> = {
  'In Progress': { label: 'Start', icon: Play, variant: 'secondary', confirm: false },
  Completed: { label: 'Complete', icon: Check, variant: 'ink', confirm: true },
  Pending: { label: 'Move back to Pending', icon: Undo2, variant: 'ghost', confirm: false },
};

/** Forward moves first, the step back last, whatever order the transition table lists them in. */
const BUTTON_ORDER: readonly OrderStatus[] = ['In Progress', 'Completed', 'Pending'];

const actions = computed(() =>
  [...allowedTransitions(props.order.status)]
    .sort((a, b) => BUTTON_ORDER.indexOf(a) - BUTTON_ORDER.indexOf(b))
    .map((target) => ({ target, ...ACTION_BY_TARGET[target] })),
);
const confirming = ref(false);

function onAction(action: (typeof actions.value)[number]) {
  if (action.confirm) confirming.value = true;
  else emit('change', action.target);
}

function onConfirm() {
  confirming.value = false;
  emit('change', 'Completed');
}
</script>

<template>
  <!-- data-order-actions lets the page put focus back here after the list reloads. -->
  <div class="actions" :data-order-actions="order.id" tabindex="-1">
    <AppButton
      v-for="action in actions"
      :key="action.target"
      class="actions__button"
      :variant="action.variant"
      :loading="busy"
      :aria-label="`${action.label} ${order.orderNumber}`"
      @click="onAction(action)"
    >
      <component :is="action.icon" v-if="!busy" :size="16" aria-hidden="true" />
      {{ action.label }}
    </AppButton>
    <template v-if="actions.length === 0">
      <span class="actions__none" aria-hidden="true">—</span>
      <span class="visually-hidden">No actions</span>
    </template>

    <ConfirmDialog
      v-if="confirming"
      :title="`Complete ${order.orderNumber}?`"
      :message="`“${order.productName}” will be marked as completed. Completed orders can't be reopened.`"
      confirm-label="Mark completed"
      @confirm="onConfirm"
      @cancel="confirming = false"
    />
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  flex-wrap: nowrap;
  gap: var(--space-2);
}
.actions__button {
  padding-inline: var(--space-4);
}
.actions__none {
  color: var(--text-muted);
}
</style>
