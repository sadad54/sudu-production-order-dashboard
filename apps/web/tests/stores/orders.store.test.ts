import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ordersApi } from '../../src/api/client';
import { ApiError } from '../../src/api/http';
import { useOrdersStore } from '../../src/stores/orders.store';
import { deferred, listResponse, makeOrder } from '../helpers/fixtures';

vi.mock('../../src/api/client', () => import('../helpers/api-client-mock'));

const list = vi.mocked(ordersApi.list);
const lastListQuery = () => list.mock.calls.at(-1)?.[0];

beforeEach(() => {
  setActivePinia(createPinia());
  vi.mocked(ordersApi.list).mockReset().mockResolvedValue(listResponse());
  vi.mocked(ordersApi.create).mockReset();
  vi.mocked(ordersApi.updateStatus).mockReset();
});

describe('orders store: loading', () => {
  it('fetchOrders goes loading → ready and keeps the page and its counts', async () => {
    list.mockResolvedValue(listResponse([makeOrder()], { overdueCount: 2 }));
    const store = useOrdersStore();

    const pending = store.fetchOrders();
    expect(store.loadState).toBe('loading');
    await pending;

    expect(store.loadState).toBe('ready');
    expect(store.items).toHaveLength(1);
    expect(store.meta?.overdueCount).toBe(2);
  });

  it('records the error when loading fails', async () => {
    list.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', "Can't reach the server"));
    const store = useOrdersStore();

    await store.fetchOrders();

    expect(store.loadState).toBe('error');
    expect(store.error?.code).toBe('NETWORK_ERROR');
  });

  it('refetches last page when page exceeds totalPages', async () => {
    list
      .mockResolvedValueOnce(listResponse([], { page: 9, totalPages: 3, total: 25 }))
      .mockResolvedValueOnce(listResponse([makeOrder()], { page: 3, totalPages: 3, total: 25 }));
    const store = useOrdersStore();

    await store.setQuery({ page: 9 });

    expect(list).toHaveBeenCalledTimes(2);
    expect(lastListQuery()).toMatchObject({ page: 3 });
    expect(store.query.page).toBe(3);
    expect(store.items).toHaveLength(1);
  });

  it('ignores a slow response that arrives after a newer one', async () => {
    const slow = deferred<ReturnType<typeof listResponse>>();
    list
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(listResponse([makeOrder({ id: 2, productName: 'New' })]));
    const store = useOrdersStore();

    const first = store.setQuery({ search: 'old' });
    await store.setQuery({ search: 'new' });
    slow.resolve(listResponse([makeOrder({ id: 1, productName: 'Old' })]));
    await first;

    expect(store.items.map((o) => o.productName)).toEqual(['New']);
  });
});

describe('orders store: query', () => {
  it('a filter change goes back to page 1', async () => {
    const store = useOrdersStore();
    await store.setQuery({ page: 4 });

    await store.setQuery({ status: 'Pending' });

    expect(store.query).toMatchObject({ status: 'Pending', page: 1 });
    expect(lastListQuery()).toMatchObject({ status: 'Pending', page: 1 });
  });

  it('sorting a new column uses its natural direction; sorting it again flips it', async () => {
    const store = useOrdersStore();

    await store.sortBy('dueDate');
    expect(store.query).toMatchObject({ sortBy: 'dueDate', sortDir: 'asc' });

    await store.sortBy('dueDate');
    expect(store.query).toMatchObject({ sortBy: 'dueDate', sortDir: 'desc' });

    await store.sortBy('priority');
    expect(store.query).toMatchObject({ sortBy: 'priority', sortDir: 'desc' });
  });
});

describe('orders store: changes', () => {
  it('createOrder saves, then reloads the list (no optimistic rows)', async () => {
    const created = makeOrder({ id: 41 });
    vi.mocked(ordersApi.create).mockResolvedValue(created);
    const store = useOrdersStore();

    const result = await store.createOrder({
      productName: 'X',
      quantity: 1,
      dueDate: '2026-12-30',
    });

    expect(result).toEqual(created);
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('updateStatus marks the order busy while saving, then reloads', async () => {
    const saving = deferred<ReturnType<typeof makeOrder>>();
    vi.mocked(ordersApi.updateStatus).mockReturnValue(saving.promise);
    const store = useOrdersStore();

    const pending = store.updateStatus(7, 'In Progress');
    expect(store.updatingIds.has(7)).toBe(true);
    saving.resolve(makeOrder({ id: 7, status: 'In Progress' }));
    await pending;

    expect(store.updatingIds.has(7)).toBe(false);
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('on a 409 conflict it reloads the list and still reports the error', async () => {
    vi.mocked(ordersApi.updateStatus).mockRejectedValue(
      new ApiError(409, 'INVALID_STATUS_TRANSITION', 'changed by someone else'),
    );
    const store = useOrdersStore();

    await expect(store.updateStatus(7, 'Completed')).rejects.toMatchObject({ status: 409 });

    expect(list).toHaveBeenCalledTimes(1);
    expect(store.updatingIds.has(7)).toBe(false);
  });
});
