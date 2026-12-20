<script setup lang="ts">
import { computed } from 'vue';
import { Layers, TriangleAlert } from 'lucide-vue-next';
import { ORDER_STATUSES, type ListOrdersMeta, type OrderStatus } from '@sudu/shared';
import { STATUS_DISPLAY } from './order-display';

/**
 * The counts across the top. They cover all orders (not just the current page or filter), and the
 * status cards double as filters: pressing one shows only that status, "All orders" clears it.
 */
const props = defineProps<{ meta: ListOrdersMeta | null; activeStatus?: OrderStatus }>();
const emit = defineEmits<{ select: [status: OrderStatus | undefined] }>();

const cards = computed(() => {
  const counts = props.meta?.countsByStatus;
  if (!counts) return [];
  const total = ORDER_STATUSES.reduce((sum, status) => sum + counts[status], 0);
  return [
    { key: 'all', label: 'All orders', count: total, status: undefined, icon: Layers, tone: 'all' },
    ...ORDER_STATUSES.map((status) => ({
      key: status,
      label: status,
      count: counts[status],
      status,
      ...STATUS_DISPLAY[status],
    })),
  ];
});
</script>

<template>
  <section v-if="meta" class="summary" aria-label="Order summary">
    <button
      v-for="card in cards"
      :key="card.key"
      type="button"
      class="summary__card"
      :class="`summary__card--${card.tone}`"
      :aria-pressed="activeStatus === card.status"
      @click="emit('select', card.status)"
    >
      <span class="summary__icon" aria-hidden="true"><component :is="card.icon" :size="18" /></span>
      <span class="summary__label">{{ card.label }}</span>
      <span class="summary__count tabular">{{ card.count }}</span>
    </button>
    <div
      class="summary__card summary__card--overdue"
      :class="{ 'is-zero': meta.overdueCount === 0 }"
    >
      <span class="summary__icon" aria-hidden="true"><TriangleAlert :size="18" /></span>
      <span class="summary__label">Overdue</span>
      <span class="summary__count tabular">{{ meta.overdueCount }}</span>
      <span class="summary__hint">open orders past their due date</span>
    </div>
  </section>

  <section v-else class="summary" aria-label="Order summary" aria-busy="true">
    <div v-for="n in 5" :key="n" class="summary__card summary__card--skeleton" aria-hidden="true" />
    <span class="visually-hidden">Loading order counts</span>
  </section>
</template>

<style scoped>
/* Phone: 2 columns under a full-width total. Tablet: 3 + 2. Desktop: one row of 5. Never a lone card. */
.summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}
.summary > :first-child {
  grid-column: 1 / -1;
}
@media (min-width: 40rem) {
  .summary {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
  .summary > .summary__card {
    grid-column: span 2;
  }
  .summary > .summary__card:nth-child(n + 4) {
    grid-column: span 3;
  }
}
@media (min-width: 64rem) {
  .summary {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
  .summary > .summary__card,
  .summary > .summary__card:nth-child(n + 4) {
    grid-column: auto;
  }
}

.summary__card {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'icon label'
    'count count'
    'hint hint';
  align-items: center;
  gap: var(--space-1) var(--space-2);
  min-height: 6.5rem;
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--surface);
  backdrop-filter: blur(var(--blur-surface));
  box-shadow: var(--shadow-card);
  color: var(--text);
  font: inherit;
  text-align: start;
  transition:
    background-color var(--duration-card) var(--ease-out),
    box-shadow var(--duration-card) var(--ease-out),
    border-color var(--duration-base),
    transform var(--duration-card) var(--ease-out);
}
button.summary__card {
  cursor: pointer;
}
button.summary__card:hover {
  background: var(--surface-hover);
  box-shadow: var(--shadow-card-hover);
}
/* The active filter: a neon edge and a short glow bar, like the active tab on sudu.ai. */
button.summary__card[aria-pressed='true'] {
  border-color: var(--text-accent);
  box-shadow:
    var(--shadow-card-hover),
    inset 0 0 0 1px var(--text-accent);
}
button.summary__card[aria-pressed='true']::after {
  content: '';
  position: absolute;
  inset: auto var(--space-4) -1px;
  height: 3px;
  border-radius: var(--radius-pill);
  background: var(--brand-neon);
  box-shadow: 0 0 12px var(--brand-neon);
}

.summary__icon {
  grid-area: icon;
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--radius-pill);
  background: var(--hover-tint);
  color: var(--text-accent);
}
.summary__card--pending .summary__icon {
  background: var(--status-pending-bg);
  color: var(--status-pending-fg);
}
.summary__card--progress .summary__icon {
  background: var(--status-progress-bg);
  color: var(--status-progress-fg);
}
.summary__card--done .summary__icon {
  background: var(--status-done-bg);
  color: var(--status-done-fg);
}
.summary__card--overdue .summary__icon {
  background: var(--danger-bg);
  color: var(--danger);
}
.summary__card--overdue:not(.is-zero) {
  border-color: color-mix(in srgb, var(--danger) 35%, transparent);
}

.summary__label {
  grid-area: label;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--text-muted);
}
.summary__count {
  grid-area: count;
  font-family: var(--font-heading);
  font-size: var(--text-3xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
}
.summary__card--overdue:not(.is-zero) .summary__count {
  color: var(--danger);
}
.summary__hint {
  grid-area: hint;
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.summary__card--skeleton {
  background: linear-gradient(90deg, var(--surface) 0%, var(--hover-tint) 50%, var(--surface) 100%);
  background-size: 200% 100%;
}

@media (prefers-reduced-motion: no-preference) {
  button.summary__card:hover {
    transform: translateY(-2px);
  }
  button.summary__card:active {
    transform: translateY(0) scale(0.98);
  }
  .summary__card--skeleton {
    animation: shimmer 1.4s ease-in-out infinite;
  }
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
</style>
