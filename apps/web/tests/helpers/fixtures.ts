import type { ListOrdersMeta, ListOrdersResponse, OrderDto } from '@sudu/shared';

/** Test data builders: each test states only the fields it cares about. */
export function makeOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  const id = overrides.id ?? 1;
  return {
    id,
    orderNumber: `PO-${String(id).padStart(5, '0')}`,
    productName: 'Hydraulic Gear Pump HP-200',
    quantity: 750,
    status: 'Pending',
    dueDate: '2026-12-19',
    createdAt: '2026-12-18T09:00:00.000Z',
    updatedAt: '2026-12-18T09:00:00.000Z',
    priority: { score: 86, level: 'High' },
    ...overrides,
  };
}

export function makeMeta(overrides: Partial<ListOrdersMeta> = {}): ListOrdersMeta {
  return {
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 1,
    countsByStatus: { Pending: 0, 'In Progress': 0, Completed: 0 },
    overdueCount: 0,
    ...overrides,
  };
}

export function listResponse(
  data: OrderDto[] = [],
  meta: Partial<ListOrdersMeta> = {},
): ListOrdersResponse {
  return { data, meta: makeMeta({ total: data.length, ...meta }) };
}

/** A promise you settle by hand, for testing what happens while a request is in flight. */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
