/**
 * Fields the order list can be sorted by. The API maps each one to a fixed SQL expression through
 * a whitelist, so user input never reaches the ORDER BY clause.
 */
export const SORTABLE_FIELDS = [
  'priority',
  'dueDate',
  'createdAt',
  'quantity',
  'productName',
] as const;
export type SortField = (typeof SORTABLE_FIELDS)[number];

export const SORT_DIRECTIONS = ['asc', 'desc'] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export const DEFAULT_SORT_FIELD: SortField = 'priority';

/** "Most important first" for priority and "newest first" for creation time; A→Z / soonest otherwise. */
export function defaultSortDirection(field: SortField): SortDirection {
  return field === 'priority' || field === 'createdAt' ? 'desc' : 'asc';
}
