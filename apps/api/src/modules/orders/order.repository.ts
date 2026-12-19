import type { IsoDate, ListOrdersQuery, OrderStatus, StatusCounts } from '@sudu/shared';

/** An order as stored, without derived display fields (order number, priority). */
export interface OrderRecord {
  id: number;
  productName: string;
  quantity: number;
  status: OrderStatus;
  dueDate: IsoDate;
  createdAt: string;
  updatedAt: string;
}

export interface NewOrderRecord {
  productName: string;
  quantity: number;
  dueDate: IsoDate;
  status: OrderStatus;
  /** Used for both createdAt and updatedAt. */
  now: string;
}

/** A validated list query plus "today", which priority sorting depends on. */
export type OrderListParams = ListOrdersQuery & { today: IsoDate };

export interface OrderSummary {
  countsByStatus: StatusCounts;
  overdueCount: number;
}

/**
 * Persistence boundary for orders. The service depends on this interface, never on SQLite.
 *
 * Methods are async on purpose even though better-sqlite3 is synchronous: a PostgreSQL (or
 * remote service) implementation would be async, and it must be able to replace this one
 * without any change to the service.
 */
export interface OrderRepository {
  list(params: OrderListParams): Promise<{ records: OrderRecord[]; total: number }>;
  summarize(today: IsoDate): Promise<OrderSummary>;
  findById(id: number): Promise<OrderRecord | null>;
  create(input: NewOrderRecord): Promise<OrderRecord>;
  /**
   * Changes the status only if it is still `expected` (a compare-and-set in one statement), so
   * two people updating the same order at once cannot silently overwrite each other.
   * Returns null when no row matched: the order is missing or its status already changed.
   */
  updateStatusIfCurrent(
    id: number,
    expected: OrderStatus,
    next: OrderStatus,
    now: string,
  ): Promise<OrderRecord | null>;
}
