<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search } from 'lucide-vue-next';
import {
  defaultSortDirection,
  SEARCH_MAX_LENGTH,
  SORTABLE_FIELDS,
  type ListOrdersQuery,
  type SortDirection,
  type SortField,
} from '@sudu/shared';
import { SORT_FIELD_LABELS, sortDirectionWords } from './order-display';

/** Search and sort controls above the table. It only reports changes; the page decides what to do. */
const props = defineProps<{ search?: string; sortBy: SortField; sortDir: SortDirection }>();
const emit = defineEmits<{ change: [patch: Partial<ListOrdersQuery>] }>();

/** Long enough to skip the requests a fast typist would cause, short enough to feel live. */
const SEARCH_DEBOUNCE_MS = 300;

const id = useId();
const searchInput = ref<HTMLInputElement | null>(null);
const searchText = ref(props.search ?? '');
let debounce: ReturnType<typeof setTimeout> | undefined;

// Keep the box in step when the search changes from outside (back button, "Clear filters").
watch(
  () => props.search,
  (value) => {
    if ((value ?? '') !== searchText.value.trim()) searchText.value = value ?? '';
  },
);

function emitSearch() {
  clearTimeout(debounce);
  const value = searchText.value.trim();
  if (value !== (props.search ?? '')) emit('change', { search: value || undefined });
}

function onSearchInput() {
  clearTimeout(debounce);
  debounce = setTimeout(emitSearch, SEARCH_DEBOUNCE_MS);
}

function onSortField(event: Event) {
  const field = (event.target as HTMLSelectElement).value as SortField;
  emit('change', { sortBy: field, sortDir: defaultSortDirection(field) });
}

function directionLabel() {
  const words = sortDirectionWords(props.sortBy);
  const other = props.sortDir === 'asc' ? 'desc' : 'asc';
  return `Sorted ${words[props.sortDir]}. Switch to ${words[other]}`;
}

/** "/" jumps to search, as on GitHub and Gmail; ignored while typing in any other field. */
function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
  event.preventDefault();
  searchInput.value?.focus();
}

onMounted(() => document.addEventListener('keydown', onGlobalKeydown));
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onGlobalKeydown);
  clearTimeout(debounce);
});
</script>

<template>
  <div class="toolbar" role="search">
    <div class="toolbar__search">
      <label :for="`${id}-search`" class="visually-hidden">Search orders</label>
      <Search class="toolbar__search-icon" :size="18" aria-hidden="true" />
      <input
        :id="`${id}-search`"
        ref="searchInput"
        v-model="searchText"
        type="search"
        class="toolbar__input"
        placeholder="Search product or PO number"
        autocomplete="off"
        :maxlength="SEARCH_MAX_LENGTH"
        :aria-describedby="`${id}-search-hint`"
        @input="onSearchInput"
        @keydown.enter.prevent="emitSearch"
      />
      <kbd class="toolbar__kbd" aria-hidden="true">/</kbd>
      <span :id="`${id}-search-hint`" class="visually-hidden">Press slash to jump here.</span>
    </div>

    <div class="toolbar__sort">
      <label :for="`${id}-sort`" class="toolbar__sort-label">Sort by</label>
      <select :id="`${id}-sort`" class="toolbar__select" :value="sortBy" @change="onSortField">
        <option v-for="field in SORTABLE_FIELDS" :key="field" :value="field">
          {{ SORT_FIELD_LABELS[field] }}
        </option>
      </select>
      <button
        type="button"
        class="toolbar__direction"
        data-test="sort-direction"
        :aria-label="directionLabel()"
        :title="directionLabel()"
        @click="emit('change', { sortDir: sortDir === 'asc' ? 'desc' : 'asc' })"
      >
        <ArrowDownWideNarrow v-if="sortDir === 'desc'" :size="18" aria-hidden="true" />
        <ArrowUpNarrowWide v-else :size="18" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.toolbar__search {
  position: relative;
  flex: 1 1 16rem;
  display: flex;
  align-items: center;
}
.toolbar__search-icon {
  position: absolute;
  inset-inline-start: var(--space-4);
  color: var(--text-muted);
  pointer-events: none;
}
.toolbar__input,
.toolbar__select {
  min-height: var(--touch-target);
  border: 1px solid var(--border-input);
  border-radius: var(--radius-pill);
  background: var(--surface-solid);
  color: var(--text);
  font: inherit;
  font-size: var(--text-sm);
  transition:
    border-color var(--duration-base),
    box-shadow var(--duration-base);
}
.toolbar__input {
  width: 100%;
  padding: var(--space-2) var(--space-8) var(--space-2) calc(var(--space-4) + 1.75rem);
}
.toolbar__input::placeholder {
  color: var(--text-muted);
}
.toolbar__input:hover,
.toolbar__select:hover {
  border-color: var(--text-accent);
}
.toolbar__input:focus-visible,
.toolbar__select:focus-visible {
  border-color: var(--text-accent);
  box-shadow: 0 0 0 3px var(--hover-tint);
}
.toolbar__kbd {
  position: absolute;
  inset-inline-end: var(--space-4);
  min-width: 1.5rem;
  padding: 0 var(--space-1);
  border: 1px solid var(--border-input);
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  font-family: inherit;
  font-size: var(--text-xs);
  text-align: center;
  pointer-events: none;
}
.toolbar__input:focus ~ .toolbar__kbd {
  display: none;
}

.toolbar__sort {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.toolbar__sort-label {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--text-muted);
  white-space: nowrap;
}
.toolbar__select {
  padding: var(--space-2) var(--space-4);
  cursor: pointer;
}
.toolbar__direction {
  display: inline-grid;
  place-items: center;
  width: var(--touch-target);
  height: var(--touch-target);
  border: 1px solid var(--border-input);
  border-radius: var(--radius-pill);
  background: var(--surface-solid);
  color: var(--text);
  cursor: pointer;
  transition:
    background-color var(--duration-base),
    border-color var(--duration-base);
}
.toolbar__direction:hover {
  background: var(--hover-tint);
  border-color: var(--text-accent);
}
</style>
