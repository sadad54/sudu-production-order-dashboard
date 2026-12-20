<script setup lang="ts">
import { computed } from 'vue';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FilterX,
  PackageSearch,
  TriangleAlert,
} from 'lucide-vue-next';
import type { IsoDate, ListOrdersQuery, OrderDto, SortField } from '@sudu/shared';
import type { LoadState } from '../../stores/orders.store';
import { formatDueDate, formatQuantity } from '../../utils/format';
import AppButton from '../common/AppButton.vue';
import EmptyState from '../common/EmptyState.vue';
import SkeletonRows from '../common/SkeletonRows.vue';
import { SORT_FIELD_LABELS, sortDirectionWords } from './order-display';
import PriorityBadge from './PriorityBadge.vue';
import StatusBadge from './StatusBadge.vue';

/**
 * The orders table. Below about 1,160 px of its own width (a container query, so it works wherever it is
 * placed) each row becomes a stacked card with its column names as labels.
 * It only displays and reports; sorting and status changes are decided by the page.
 */
const props = defineProps<{
  orders: OrderDto[];
  query: ListOrdersQuery;
  loadState: LoadState;
  canEdit: boolean;
  /** True when a search or status filter is on, which changes what the empty state says. */
  filtered: boolean;
  today: IsoDate;
}>();
const emit = defineEmits<{ sort: [field: SortField]; clearFilters: [] }>();
defineSlots<{ actions?(props: { order: OrderDto }): unknown; 'empty-action'?(): unknown }>();

interface Column {
  key: string;
  label: string;
  sortField?: SortField;
  numeric?: boolean;
}

const columns = computed<Column[]>(() => [
  { key: 'orderNumber', label: 'Order' },
  { key: 'productName', label: 'Product', sortField: 'productName' },
  { key: 'quantity', label: 'Quantity', sortField: 'quantity', numeric: true },
  { key: 'status', label: 'Status' },
  { key: 'dueDate', label: 'Due date', sortField: 'dueDate' },
  { key: 'priority', label: 'Priority', sortField: 'priority' },
  ...(props.canEdit ? [{ key: 'actions', label: 'Actions' }] : []),
]);

const isInitialLoad = computed(() => props.loadState === 'loading' && props.orders.length === 0);
const isEmpty = computed(() => props.loadState === 'ready' && props.orders.length === 0);

const caption = computed(() => {
  const { sortBy, sortDir } = props.query;
  return `Production orders, sorted by ${SORT_FIELD_LABELS[sortBy].toLowerCase()}, ${sortDirectionWords(sortBy)[sortDir]}`;
});

function ariaSort(column: Column) {
  if (!column.sortField || column.sortField !== props.query.sortBy) return undefined;
  return props.query.sortDir === 'asc' ? 'ascending' : 'descending';
}

const rows = computed(() =>
  props.orders.map((order) => ({
    order,
    quantity: formatQuantity(order.quantity),
    due: formatDueDate(order.dueDate, props.today),
    isLate: order.status !== 'Completed' && order.dueDate < props.today,
  })),
);
</script>

<template>
  <div class="orders" :aria-busy="loadState === 'loading'">
    <EmptyState
      v-if="isEmpty && filtered"
      title="No orders match your filters"
      message="Try a different search or status, or clear the filters to see every order."
      :icon="PackageSearch"
    >
      <AppButton variant="ink" data-test="clear-filters" @click="emit('clearFilters')">
        <FilterX :size="16" aria-hidden="true" />
        Clear filters
      </AppButton>
    </EmptyState>

    <EmptyState
      v-else-if="isEmpty"
      title="No production orders yet"
      message="Orders appear here as soon as they are created, sorted with the most urgent first."
    >
      <slot name="empty-action" />
    </EmptyState>

    <table
      v-else
      class="orders__table"
      :class="{ 'is-refreshing': loadState === 'loading' && !isInitialLoad }"
    >
      <caption class="visually-hidden">
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            :class="{ 'is-numeric': column.numeric }"
            :aria-sort="ariaSort(column)"
          >
            <button
              v-if="column.sortField"
              type="button"
              class="orders__sort"
              :class="{ 'is-active': ariaSort(column) }"
              @click="emit('sort', column.sortField)"
            >
              {{ column.label }}
              <ArrowUp v-if="ariaSort(column) === 'ascending'" :size="14" aria-hidden="true" />
              <ArrowDown
                v-else-if="ariaSort(column) === 'descending'"
                :size="14"
                aria-hidden="true"
              />
              <ArrowUpDown v-else class="orders__sort-hint" :size="14" aria-hidden="true" />
            </button>
            <template v-else>{{ column.label }}</template>
          </th>
        </tr>
      </thead>
      <tbody>
        <SkeletonRows v-if="isInitialLoad" :rows="6" :columns="columns.length" />
        <tr v-for="row in rows" v-else :key="row.order.id" :class="{ 'is-late': row.isLate }">
          <td data-label="Order" class="orders__number tabular">{{ row.order.orderNumber }}</td>
          <td data-label="Product" class="orders__product">{{ row.order.productName }}</td>
          <td data-label="Quantity" class="is-numeric tabular">{{ row.quantity }}</td>
          <td data-label="Status"><StatusBadge :status="row.order.status" /></td>
          <td data-label="Due date" class="orders__due">
            <span v-if="row.order.status !== 'Completed'" class="orders__due-relative">
              <TriangleAlert v-if="row.isLate" :size="14" aria-hidden="true" />
              {{ row.due.relative }}
            </span>
            <time :datetime="row.order.dueDate" class="orders__due-date">{{
              row.due.absolute
            }}</time>
          </td>
          <td data-label="Priority"><PriorityBadge :order="row.order" :today="today" /></td>
          <td v-if="canEdit" data-label="Actions" class="orders__actions">
            <slot name="actions" :order="row.order" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.orders {
  container-type: inline-size;
}
.orders__table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--text-sm);
  transition: opacity var(--duration-base);
}
.orders__table.is-refreshing {
  opacity: 0.6;
}

th {
  padding: var(--space-3) var(--space-4);
  border-block-end: 1px solid var(--border);
  color: var(--text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  letter-spacing: 0.04em;
  text-align: start;
  text-transform: uppercase;
  white-space: nowrap;
}
.is-numeric {
  text-align: end;
}
.orders__sort {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2rem;
  margin: calc(-1 * var(--space-1)) calc(-1 * var(--space-2));
  padding: var(--space-1) var(--space-2);
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}
.orders__sort:hover {
  background: var(--hover-tint);
  color: var(--text);
}
.orders__sort.is-active {
  color: var(--text-accent);
}
.orders__sort-hint {
  opacity: 0.45;
}

td {
  padding: var(--space-3) var(--space-4);
  border-block-end: 1px solid var(--border);
  vertical-align: middle;
}
tbody tr {
  transition: background-color var(--duration-base);
}
tbody tr:hover {
  background: var(--hover-tint);
}
tbody tr:last-child td {
  border-block-end: 0;
}
.orders__number {
  font-weight: var(--weight-semibold);
  white-space: nowrap;
}
.orders__product {
  max-width: 22rem;
  font-weight: var(--weight-medium);
  overflow-wrap: anywhere;
}
.orders__due {
  white-space: nowrap;
}
.orders__due-relative {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-weight: var(--weight-semibold);
}
.is-late .orders__due-relative {
  color: var(--danger);
}
.orders__due-date {
  display: block;
  color: var(--text-muted);
  font-size: var(--text-xs);
}
.orders__actions {
  white-space: nowrap;
}

/*
 * Narrower than the full table (about 1,155 px with every column on one line, measured): each order
 * becomes a card, with the column names next to the values. Cards flow into as many columns as fit.
 */
@container (max-width: 72.5rem) {
  .orders__table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .orders__table,
  .orders__table tbody {
    display: block;
  }
  .orders__table tbody {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
    gap: var(--space-3);
    padding: var(--space-3) 0;
  }
  tbody tr {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3) var(--space-4);
    padding: var(--space-4);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    background: var(--surface-solid);
  }
  tbody tr.is-late {
    border-inline-start: 3px solid var(--danger);
  }
  td {
    display: grid;
    justify-items: start;
    gap: var(--space-1);
    padding: 0;
    border: 0;
    text-align: start;
  }
  td.is-numeric {
    text-align: start;
  }
  td[data-label]::before {
    content: attr(data-label);
    color: var(--text-muted);
    font-size: var(--text-xs);
    font-weight: var(--weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .orders__product,
  .orders__actions {
    grid-column: 1 / -1;
    max-width: none;
  }
  .orders__actions :deep(.actions) {
    flex-wrap: wrap;
  }
  .orders__product {
    order: -1;
    font-size: var(--text-base);
  }
  .orders__number {
    order: -2;
  }
  .skeleton-row,
  :deep(.skeleton-row) {
    display: grid;
  }
}
</style>
