import { watch } from 'vue';
import type { LocationQuery, Router } from 'vue-router';
import { defaultSortDirection, listOrdersQuerySchema, type ListOrdersQuery } from '@sudu/shared';
import { DEFAULT_ORDER_QUERY, type OrdersStore } from '../stores/orders.store';

const QUERY_KEYS = ['status', 'search', 'sortBy', 'sortDir', 'page', 'pageSize'] as const;
type QueryKey = (typeof QUERY_KEYS)[number];
type UrlQuery = Partial<Record<QueryKey, string>>;

/**
 * Reads the list query from the URL. Unknown parameters are ignored and invalid ones fall back to
 * their defaults one by one, so a link with one bad value still opens the rest of the view.
 */
export function parseOrderQuery(location: LocationQuery): ListOrdersQuery {
  const raw: UrlQuery = {};
  for (const key of QUERY_KEYS) {
    const value = location[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === 'string') raw[key] = first;
  }
  for (let attempt = 0; attempt <= QUERY_KEYS.length; attempt++) {
    const result = listOrdersQuerySchema.safeParse(raw);
    if (result.success) return result.data;
    for (const issue of result.error.issues) delete raw[issue.path[0] as QueryKey];
  }
  return { ...DEFAULT_ORDER_QUERY };
}

/** Writes the query as URL parameters, leaving out defaults so links stay short and readable. */
export function toUrlQuery(query: ListOrdersQuery): UrlQuery {
  const url: UrlQuery = {};
  for (const key of QUERY_KEYS) {
    const value = query[key];
    const fallback =
      key === 'sortDir' ? defaultSortDirection(query.sortBy) : DEFAULT_ORDER_QUERY[key];
    if (value !== undefined && value !== fallback) url[key] = String(value);
  }
  return url;
}

/** Compares two sets of URL parameters regardless of their order. */
const sameQuery = (a: object, b: object) =>
  JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/**
 * Keeps the orders list and the URL in step, both ways: filters, sort and page survive a refresh,
 * can be shared as a link, and the browser's back button steps back through them.
 */
export function useOrderQueryUrl(store: OrdersStore, router: Router): void {
  const path = router.currentRoute.value.path;

  const initial = parseOrderQuery(router.currentRoute.value.query);
  void store.replaceQuery(initial);
  // Tidy an invalid or untidy URL without adding a history entry.
  if (!sameQuery(toUrlQuery(initial), router.currentRoute.value.query)) {
    void router.replace({ path, query: toUrlQuery(initial) });
  }

  // The user changed the view: record it as a new history entry, so back undoes it.
  watch(
    () => store.query,
    (query) => {
      const route = router.currentRoute.value;
      if (route.path !== path) return;
      const next = toUrlQuery(query);
      if (!sameQuery(next, toUrlQuery(parseOrderQuery(route.query)))) {
        void router.push({ path, query: next });
      }
    },
  );

  // The URL changed (back/forward, or a pasted link): load what it describes.
  watch(
    () => router.currentRoute.value,
    (route) => {
      if (route.path !== path) return;
      const parsed = parseOrderQuery(route.query);
      if (!sameQuery(toUrlQuery(parsed), toUrlQuery(store.query))) void store.replaceQuery(parsed);
    },
  );
}
