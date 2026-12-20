import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  defaultSortDirection,
  listOrdersQuerySchema,
  type CreateOrderInput,
  type ListOrdersMeta,
  type ListOrdersQuery,
  type OrderDto,
  type OrderStatus,
  type SortField,
} from '@sudu/shared';
import { ordersApi } from '../api/client';
import { ApiError } from '../api/http';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/** The list view with nothing chosen: the same defaults the API applies. */
export const DEFAULT_ORDER_QUERY: ListOrdersQuery = Object.freeze(listOrdersQuerySchema.parse({}));

/** Status codes after which the list on screen is known to be out of date. */
const STALE_LIST_STATUSES = new Set([404, 409]);

function toApiError(error: unknown): ApiError {
  return error instanceof ApiError
    ? error
    : new ApiError(0, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}

/**
 * The orders list as the server last described it, plus the query that produced it.
 * The server stays the source of truth: after any change the list is reloaded rather than patched,
 * so sorting by priority, counts and paging can never drift from what the database holds.
 */
export const useOrdersStore = defineStore('orders', () => {
  const query = ref<ListOrdersQuery>({ ...DEFAULT_ORDER_QUERY });
  const items = ref<OrderDto[]>([]);
  const meta = ref<ListOrdersMeta | null>(null);
  const loadState = ref<LoadState>('idle');
  const error = ref<ApiError | null>(null);
  const updatingIds = ref(new Set<number>());

  const hasActiveFilters = computed(() => Boolean(query.value.status || query.value.search));

  // Each fetch takes a number; only the newest one may write its answer (typing fast, paging quickly).
  let latestRequest = 0;

  async function fetchOrders(): Promise<void> {
    const request = ++latestRequest;
    loadState.value = 'loading';
    error.value = null;
    try {
      const response = await ordersApi.list(query.value);
      if (request !== latestRequest) return;

      // A page past the end (an old link, or the last order on a page just changed): show the last page.
      const lastPage = Math.max(1, response.meta.totalPages);
      if (query.value.page > lastPage) {
        query.value = { ...query.value, page: lastPage };
        return fetchOrders();
      }
      items.value = response.data;
      meta.value = response.meta;
      loadState.value = 'ready';
    } catch (caught) {
      if (request !== latestRequest) return;
      error.value = toApiError(caught);
      loadState.value = 'error';
    }
  }

  /** Changes part of the query. Anything except an explicit page change goes back to page 1. */
  function setQuery(patch: Partial<ListOrdersQuery>): Promise<void> {
    query.value = { ...query.value, ...patch, page: patch.page ?? 1 };
    return fetchOrders();
  }

  /** Replaces the whole query, e.g. from the URL. */
  function replaceQuery(next: ListOrdersQuery): Promise<void> {
    query.value = { ...next };
    return fetchOrders();
  }

  /** Clicking a column: a new column starts in its natural direction, the same column flips. */
  function sortBy(field: SortField): Promise<void> {
    const { sortBy: current, sortDir } = query.value;
    const nextDir =
      current === field ? (sortDir === 'asc' ? 'desc' : 'asc') : defaultSortDirection(field);
    return setQuery({ sortBy: field, sortDir: nextDir });
  }

  async function createOrder(input: CreateOrderInput): Promise<OrderDto> {
    const created = await ordersApi.create(input);
    await fetchOrders();
    return created;
  }

  async function updateStatus(id: number, status: OrderStatus): Promise<OrderDto> {
    updatingIds.value.add(id);
    try {
      const updated = await ordersApi.updateStatus(id, status);
      await fetchOrders();
      return updated;
    } catch (caught) {
      if (caught instanceof ApiError && STALE_LIST_STATUSES.has(caught.status)) await fetchOrders();
      throw caught;
    } finally {
      updatingIds.value.delete(id);
    }
  }

  return {
    query,
    items,
    meta,
    loadState,
    error,
    updatingIds,
    hasActiveFilters,
    fetchOrders,
    setQuery,
    replaceQuery,
    sortBy,
    createOrder,
    updateStatus,
  };
});

export type OrdersStore = ReturnType<typeof useOrdersStore>;
