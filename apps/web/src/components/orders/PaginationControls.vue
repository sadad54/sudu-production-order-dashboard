<script setup lang="ts">
import { computed, useId } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { MAX_PAGE_SIZE, type ListOrdersMeta } from '@sudu/shared';

/** Page navigation under the table: where you are, previous/next, a short page list and page size. */
const props = defineProps<{ meta: ListOrdersMeta }>();
const emit = defineEmits<{ page: [page: number]; pageSize: [size: number] }>();

const PAGE_SIZE_OPTIONS = [10, 25, 50, MAX_PAGE_SIZE];
/** Up to this many pages, every page gets a button; beyond it, the list is shortened. */
const SHOW_ALL_PAGES_UP_TO = 7;

const id = useId();
const range = computed(() => {
  const { page, pageSize, total } = props.meta;
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  return { from, to: Math.min(page * pageSize, total) };
});

/** First, last and the pages either side of the current one; `null` marks a gap. */
const pages = computed<(number | null)[]>(() => {
  const { page, totalPages } = props.meta;
  if (totalPages <= SHOW_ALL_PAGES_UP_TO)
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  const wanted = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);
  return wanted.flatMap((n, i) => (i > 0 && n - wanted[i - 1]! > 1 ? [null, n] : [n]));
});
</script>

<template>
  <div class="pagination">
    <p class="pagination__summary" role="status">
      Showing <span class="tabular">{{ range.from }}–{{ range.to }}</span> of
      <span class="tabular">{{ meta.total }}</span>
    </p>

    <nav aria-label="Pagination">
      <ul class="pagination__pages">
        <li>
          <button
            type="button"
            class="pagination__button"
            aria-label="Previous page"
            :disabled="meta.page <= 1"
            @click="emit('page', meta.page - 1)"
          >
            <ChevronLeft :size="18" aria-hidden="true" />
          </button>
        </li>
        <li v-for="(n, index) in pages" :key="n ?? `gap-${index}`">
          <span v-if="n === null" class="pagination__gap" aria-hidden="true">…</span>
          <button
            v-else
            type="button"
            class="pagination__button tabular"
            :aria-label="`Page ${n}`"
            :aria-current="n === meta.page ? 'page' : undefined"
            @click="n !== meta.page && emit('page', n)"
          >
            {{ n }}
          </button>
        </li>
        <li>
          <button
            type="button"
            class="pagination__button"
            aria-label="Next page"
            :disabled="meta.page >= meta.totalPages"
            @click="emit('page', meta.page + 1)"
          >
            <ChevronRight :size="18" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </nav>

    <div class="pagination__size">
      <label :for="`${id}-size`">Rows per page</label>
      <select
        :id="`${id}-size`"
        :value="meta.pageSize"
        @change="emit('pageSize', Number(($event.target as HTMLSelectElement).value))"
      >
        <option v-for="size in PAGE_SIZE_OPTIONS" :key="size" :value="size">{{ size }}</option>
      </select>
    </div>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  font-size: var(--text-sm);
}
.pagination__summary {
  color: var(--text-muted);
}
.pagination__pages {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.pagination__button {
  display: inline-grid;
  place-items: center;
  min-width: var(--touch-target);
  height: var(--touch-target);
  padding: 0 var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text);
  font: inherit;
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition:
    background-color var(--duration-base),
    border-color var(--duration-base);
}
.pagination__button:hover:not(:disabled) {
  background: var(--hover-tint);
}
.pagination__button[aria-current='page'] {
  background: var(--ink);
  color: var(--on-ink);
}
.pagination__button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.pagination__gap {
  padding: 0 var(--space-1);
  color: var(--text-muted);
}
.pagination__size {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
}
.pagination__size select {
  min-height: var(--touch-target);
  padding: 0 var(--space-3);
  border: 1px solid var(--border-input);
  border-radius: var(--radius-pill);
  background: var(--surface-solid);
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
</style>
