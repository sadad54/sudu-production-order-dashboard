<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { explainPriority, type IsoDate, type OrderDto } from '@sudu/shared';
import { PRIORITY_TONE } from './order-display';
import PriorityExplanation from './PriorityExplanation.vue';

/**
 * The priority pill. Pressing it opens a small explanation next to it (non-modal: the rest of the
 * page stays usable). Esc or a click elsewhere closes it; Esc returns focus to the pill.
 */
const props = defineProps<{ order: OrderDto; today: IsoDate }>();

const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const panelId = useId();

const breakdown = computed(() => explainPriority(props.order, props.today));

async function show() {
  open.value = true;
  await nextTick();
  root.value?.querySelector<HTMLElement>('[role="dialog"]')?.focus();
}

function close({ returnFocus }: { returnFocus: boolean }) {
  if (!open.value) return;
  open.value = false;
  if (returnFocus) trigger.value?.focus();
}

function onOutsidePointer(event: PointerEvent | MouseEvent) {
  if (!root.value?.contains(event.target as Node)) close({ returnFocus: false });
}

watch(open, (isOpen) => {
  if (isOpen) document.addEventListener('pointerdown', onOutsidePointer);
  else document.removeEventListener('pointerdown', onOutsidePointer);
});
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsidePointer));
</script>

<template>
  <span v-if="!order.priority" class="priority-none">
    <span aria-hidden="true">—</span>
    <span class="visually-hidden">No priority (completed)</span>
  </span>

  <span v-else ref="root" class="priority" @keydown.esc.stop="close({ returnFocus: true })">
    <button
      ref="trigger"
      type="button"
      class="priority__badge"
      :class="`priority__badge--${PRIORITY_TONE[order.priority.level]}`"
      :aria-expanded="open"
      :aria-controls="open ? panelId : undefined"
      @click="open ? close({ returnFocus: false }) : show()"
    >
      <!-- No aria-label: the name is the visible text plus hidden words, so "High 86" stays in it (WCAG 2.5.3). -->
      <span class="visually-hidden">Priority </span>
      <span class="priority__level">{{ order.priority.level }}</span>
      <!-- A non-breaking space keeps "High" and "86" separate words in the name; plain spaces collapse. -->
      <span class="visually-hidden">&nbsp;</span>
      <span class="priority__meter" aria-hidden="true">
        <span :style="{ width: `${order.priority.score}%` }" />
      </span>
      <span class="priority__score tabular">{{ order.priority.score }}</span>
      <span class="visually-hidden">. Why this priority?</span>
    </button>
    <PriorityExplanation
      v-if="open && breakdown"
      :id="panelId"
      class="priority__panel"
      :breakdown="breakdown"
      :quantity="order.quantity"
      :today="today"
      @close="close({ returnFocus: true })"
    />
  </span>
</template>

<style scoped>
.priority {
  position: relative;
  display: inline-block;
}
.priority-none {
  color: var(--text-muted);
}
.priority__badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2rem;
  padding: var(--space-1) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
  cursor: pointer;
  transition:
    border-color var(--duration-base),
    box-shadow var(--duration-base),
    transform var(--duration-base) var(--ease-out);
}
.priority__badge:hover,
.priority__badge[aria-expanded='true'] {
  border-color: currentColor;
  box-shadow: var(--shadow-raised);
}
.priority__badge--high {
  background: var(--priority-high-bg);
  color: var(--priority-high-fg);
}
.priority__badge--medium {
  background: var(--priority-medium-bg);
  color: var(--priority-medium-fg);
}
.priority__badge--low {
  background: var(--priority-low-bg);
  color: var(--priority-low-fg);
}
.priority__meter {
  width: 2.25rem;
  height: 4px;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, currentColor 20%, transparent);
  overflow: hidden;
}
.priority__meter span {
  display: block;
  height: 100%;
  background: currentColor;
}
.priority__panel {
  position: absolute;
  z-index: 20;
  inset-block-start: calc(100% + var(--space-2));
  inset-inline-end: 0;
}
@media (prefers-reduced-motion: no-preference) {
  .priority__badge:active {
    transform: scale(0.97);
  }
}
</style>
