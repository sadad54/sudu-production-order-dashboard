import {
  VALIDATION_MESSAGES,
  listOrdersQuerySchema,
  type CreateOrderInput,
  type OrderStatus,
} from '@sudu/shared';
import { OrderService } from '../../../src/modules/orders/order.service';
import { createFixedClock } from '../../../src/shared/clock';
import {
  InvalidStatusTransitionError,
  NotFoundError,
  StatusChangedConcurrentlyError,
  ValidationError,
} from '../../../src/shared/errors/app-errors';
import { InMemoryOrderRepository } from '../../fakes/in-memory-order.repository';

const NOW = '2026-12-18T09:00:00.000Z';
const TODAY = '2026-12-18';

let repo: InMemoryOrderRepository;
let service: OrderService;

const input = (overrides: Partial<CreateOrderInput> = {}): CreateOrderInput => ({
  productName: 'Hydraulic Pump',
  quantity: 750,
  dueDate: '2026-12-19',
  ...overrides,
});

/** Creates an order and moves it to `status` through the service's own rules. */
async function orderWithStatus(status: OrderStatus): Promise<number> {
  const { id } = await service.create(input());
  if (status !== 'Pending') await service.updateStatus(id, 'In Progress');
  if (status === 'Completed') await service.updateStatus(id, 'Completed');
  return id;
}

beforeEach(() => {
  repo = new InMemoryOrderRepository();
  service = new OrderService(repo, createFixedClock(NOW));
});

describe('OrderService.create', () => {
  it('creates a Pending order with server timestamps, order number and priority', async () => {
    expect(await service.create(input())).toEqual({
      id: 1,
      orderNumber: 'PO-00001',
      productName: 'Hydraulic Pump',
      quantity: 750,
      status: 'Pending',
      dueDate: '2026-12-19',
      createdAt: NOW,
      updatedAt: NOW,
      priority: { score: 86, level: 'High' },
    });
  });

  it('rejects a due date in the past with a dueDate field error and saves nothing', async () => {
    const attempt = service.create(input({ dueDate: '2026-12-17' }));
    await expect(attempt).rejects.toThrow(ValidationError);
    await expect(attempt).rejects.toMatchObject({
      details: [{ field: 'dueDate', message: VALIDATION_MESSAGES.dueDateInPast }],
    });
    expect(await repo.findById(1)).toBeNull();
  });

  it('accepts a due date of today', async () => {
    expect((await service.create(input({ dueDate: TODAY }))).dueDate).toBe(TODAY);
  });
});

describe('OrderService.updateStatus', () => {
  const LATER = '2026-12-18T15:30:00.000Z';

  it('moves an order to an allowed status and stamps updatedAt', async () => {
    const id = await orderWithStatus('Pending');
    service = new OrderService(repo, createFixedClock(LATER));

    const updated = await service.updateStatus(id, 'In Progress');
    expect(updated).toMatchObject({ status: 'In Progress', createdAt: NOW, updatedAt: LATER });
    expect((await repo.findById(id))?.status).toBe('In Progress');
  });

  it('drops the priority once an order is completed', async () => {
    const id = await orderWithStatus('In Progress');
    expect((await service.updateStatus(id, 'Completed')).priority).toBeNull();
  });

  it.each<[OrderStatus, OrderStatus]>([
    ['Completed', 'Pending'],
    ['Completed', 'In Progress'],
    ['Pending', 'Completed'],
    ['Pending', 'Pending'],
  ])('refuses %s → %s and leaves the order unchanged', async (from, to) => {
    const id = await orderWithStatus(from);
    const attempt = service.updateStatus(id, to);
    await expect(attempt).rejects.toThrow(InvalidStatusTransitionError);
    await expect(attempt).rejects.toThrow(`Cannot change status from ${from} to ${to}`);
    expect((await repo.findById(id))?.status).toBe(from);
  });

  it('reports a missing order as not found', async () => {
    await expect(service.updateStatus(999, 'In Progress')).rejects.toThrow(NotFoundError);
  });

  it('reports a conflict when someone else changed the status first', async () => {
    const id = await orderWithStatus('Pending');
    const realUpdate = repo.updateStatusIfCurrent.bind(repo);
    jest.spyOn(repo, 'updateStatusIfCurrent').mockImplementationOnce(async (...args) => {
      repo.forceStatus(id, 'In Progress'); // another manager got there between read and write
      return realUpdate(...args);
    });

    const attempt = service.updateStatus(id, 'In Progress');
    await expect(attempt).rejects.toThrow(StatusChangedConcurrentlyError);
    await expect(attempt).rejects.toMatchObject({ statusCode: 409 });
  });

  it('reports not found when the order disappeared between read and write', async () => {
    const id = await orderWithStatus('Pending');
    const realUpdate = repo.updateStatusIfCurrent.bind(repo);
    jest.spyOn(repo, 'updateStatusIfCurrent').mockImplementationOnce(async (...args) => {
      repo.remove(id);
      return realUpdate(...args);
    });

    await expect(service.updateStatus(id, 'In Progress')).rejects.toThrow(NotFoundError);
  });
});

describe('OrderService.list', () => {
  const query = (raw: Record<string, unknown> = {}) => listOrdersQuerySchema.parse(raw);

  it('returns an empty first page with zero counts', async () => {
    expect(await service.list(query())).toEqual({
      data: [],
      meta: {
        page: 1,
        pageSize: 10,
        total: 0,
        totalPages: 1,
        countsByStatus: { Pending: 0, 'In Progress': 0, Completed: 0 },
        overdueCount: 0,
      },
    });
  });

  it('returns DTOs with paging metadata and filter-independent counts', async () => {
    await orderWithStatus('Pending');
    await orderWithStatus('Pending');
    await orderWithStatus('Completed');

    const result = await service.list(query({ status: 'Pending', pageSize: '1' }));
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({ orderNumber: 'PO-00001', priority: { score: 86 } });
    expect(result.meta).toMatchObject({
      total: 2,
      totalPages: 2,
      countsByStatus: { Pending: 2, 'In Progress': 0, Completed: 1 },
    });
  });

  it('counts open orders past their due date as overdue, using the clock', async () => {
    await service.create(input({ dueDate: TODAY }));
    service = new OrderService(repo, createFixedClock('2026-12-20T09:00:00.000Z'));
    expect((await service.list(query())).meta.overdueCount).toBe(1);
  });
});
