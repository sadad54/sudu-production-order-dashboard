import {
  INITIAL_ORDER_STATUS,
  VALIDATION_MESSAGES,
  canTransition,
  isBefore,
  type CreateOrderInput,
  type ListOrdersQuery,
  type ListOrdersResponse,
  type OrderDto,
  type OrderStatus,
} from '@sudu/shared';
import type { Clock } from '../../shared/clock';
import {
  InvalidStatusTransitionError,
  NotFoundError,
  StatusChangedConcurrentlyError,
  ValidationError,
} from '../../shared/errors/app-errors';
import { toOrderDto } from './order.mapper';
import type { OrderRepository } from './order.repository';

const RESOURCE = 'Order';

/**
 * Business rules for production orders. It knows nothing about HTTP or SQL: it receives
 * already-validated input, applies the rules that need state or time (status workflow,
 * "not in the past", initial status), and talks to storage only through OrderRepository.
 */
export class OrderService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly clock: Clock,
  ) {}

  async list(query: ListOrdersQuery): Promise<ListOrdersResponse> {
    const today = this.clock.today();
    const [page, summary] = await Promise.all([
      this.orders.list({ ...query, today }),
      this.orders.summarize(today),
    ]);

    return {
      data: page.records.map((record) => toOrderDto(record, today)),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total: page.total,
        totalPages: Math.max(1, Math.ceil(page.total / query.pageSize)),
        ...summary,
      },
    };
  }

  async create(input: CreateOrderInput): Promise<OrderDto> {
    const today = this.clock.today();
    if (isBefore(input.dueDate, today)) {
      throw new ValidationError([{ field: 'dueDate', message: VALIDATION_MESSAGES.dueDateInPast }]);
    }

    const record = await this.orders.create({
      ...input,
      status: INITIAL_ORDER_STATUS,
      now: this.clock.now().toISOString(),
    });
    return toOrderDto(record, today);
  }

  async updateStatus(id: number, next: OrderStatus): Promise<OrderDto> {
    const current = await this.orders.findById(id);
    if (!current) throw new NotFoundError(RESOURCE);
    if (!canTransition(current.status, next)) {
      throw new InvalidStatusTransitionError(current.status, next);
    }

    const now = this.clock.now();
    const updated = await this.orders.updateStatusIfCurrent(
      id,
      current.status,
      next,
      now.toISOString(),
    );
    if (updated) return toOrderDto(updated, this.clock.today());

    // The status changed (or the order vanished) between our read and our write.
    const latest = await this.orders.findById(id);
    if (!latest) throw new NotFoundError(RESOURCE);
    throw new StatusChangedConcurrentlyError(latest.status);
  }
}
