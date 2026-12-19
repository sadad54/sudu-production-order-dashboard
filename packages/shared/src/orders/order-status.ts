/**
 * Production order statuses and the workflow between them.
 *
 * The allowed changes are stored as data (a lookup table) rather than if/else logic, so a new
 * status such as "On Hold" means adding entries here; no caller has to change (open/closed).
 * The API enforces this table and the UI uses it to decide which action buttons to show.
 */
export const ORDER_STATUSES = ['Pending', 'In Progress', 'Completed'] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Every order starts here; the server sets it, never the client. */
export const INITIAL_ORDER_STATUS: OrderStatus = 'Pending';

export const STATUS_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  Pending: ['In Progress'],
  'In Progress': ['Pending', 'Completed'],
  Completed: [], // final: a completed order cannot be reopened
};

export function allowedTransitions(from: OrderStatus): readonly OrderStatus[] {
  return STATUS_TRANSITIONS[from];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return allowedTransitions(from).includes(to);
}
