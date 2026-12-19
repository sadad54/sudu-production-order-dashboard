import {
  ORDER_STATUSES,
  isBefore,
  type IsoDate,
  type OrderStatus,
  type StatusCounts,
} from '@sudu/shared';
import type {
  NewOrderRecord,
  OrderListParams,
  OrderRecord,
  OrderRepository,
  OrderSummary,
} from '../../src/modules/orders/order.repository';

/**
 * A plain in-memory OrderRepository for service unit tests. Because OrderService depends only on
 * the interface, it runs unchanged against this fake: the proof of dependency inversion.
 *
 * It filters by status and paginates but does not sort; sorting and search are SQL concerns,
 * tested against the real SQLite repository.
 */
export class InMemoryOrderRepository implements OrderRepository {
  private readonly records = new Map<number, OrderRecord>();
  private nextId = 1;

  async list(params: OrderListParams): Promise<{ records: OrderRecord[]; total: number }> {
    const matching = [...this.records.values()].filter(
      (r) => !params.status || r.status === params.status,
    );
    const start = (params.page - 1) * params.pageSize;
    return {
      records: matching.slice(start, start + params.pageSize).map((r) => ({ ...r })),
      total: matching.length,
    };
  }

  async summarize(today: IsoDate): Promise<OrderSummary> {
    const countsByStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as StatusCounts;
    let overdueCount = 0;
    for (const r of this.records.values()) {
      countsByStatus[r.status] += 1;
      if (r.status !== 'Completed' && isBefore(r.dueDate, today)) overdueCount += 1;
    }
    return { countsByStatus, overdueCount };
  }

  async findById(id: number): Promise<OrderRecord | null> {
    const record = this.records.get(id);
    return record ? { ...record } : null;
  }

  async create({ now, ...input }: NewOrderRecord): Promise<OrderRecord> {
    const record: OrderRecord = { id: this.nextId++, ...input, createdAt: now, updatedAt: now };
    this.records.set(record.id, record);
    return { ...record };
  }

  async updateStatusIfCurrent(
    id: number,
    expected: OrderStatus,
    next: OrderStatus,
    now: string,
  ): Promise<OrderRecord | null> {
    const record = this.records.get(id);
    if (!record || record.status !== expected) return null;
    record.status = next;
    record.updatedAt = now;
    return { ...record };
  }

  /** Test helper: simulates another user changing an order behind the service's back. */
  forceStatus(id: number, status: OrderStatus): void {
    const record = this.records.get(id);
    if (record) record.status = status;
  }

  /** Test helper: simulates another user's request removing an order. */
  remove(id: number): void {
    this.records.delete(id);
  }
}
