import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { ordersApi } from '../../src/api/client';
import { useOrderQueryUrl } from '../../src/composables/useOrderQueryUrl';
import { useOrdersStore } from '../../src/stores/orders.store';
import { listResponse } from '../helpers/fixtures';

vi.mock('../../src/api/client', () => import('../helpers/api-client-mock'));

async function setup(path: string) {
  setActivePinia(createPinia());
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  });
  await router.push(path);
  const store = useOrdersStore();
  const scope = effectScope();
  scope.run(() => useOrderQueryUrl(store, router));
  await flushPromises();
  return { router, store, scope };
}

beforeEach(() => {
  vi.mocked(ordersApi.list).mockReset().mockResolvedValue(listResponse());
});

describe('useOrderQueryUrl', () => {
  it('loads the view described by the URL', async () => {
    vi.mocked(ordersApi.list).mockResolvedValue(
      listResponse([], { page: 2, totalPages: 3, total: 25 }),
    );
    const { store } = await setup('/?status=Pending&page=2');
    expect(store.query).toMatchObject({ status: 'Pending', page: 2 });
    expect(ordersApi.list).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Pending', page: 2 }),
    );
  });

  it('falls back to defaults for invalid values', async () => {
    const { store } = await setup('/?pageSize=999');
    expect(store.query.pageSize).toBe(10);
  });

  it('keeps the valid parts of a partly invalid URL', async () => {
    const { store } = await setup('/?status=Pending&pageSize=999&utm_source=mail');
    expect(store.query).toMatchObject({ status: 'Pending', pageSize: 10 });
  });

  it('writes changes back to the URL, leaving out default values', async () => {
    const { store, router } = await setup('/');

    await store.setQuery({ search: 'pump', status: 'In Progress' });
    await flushPromises();

    expect(router.currentRoute.value.query).toEqual({ search: 'pump', status: 'In Progress' });
  });

  it('follows the back button', async () => {
    const { store, router } = await setup('/?status=Completed');
    await store.setQuery({ status: 'Pending' });
    await flushPromises();

    router.back();
    await vi.waitFor(() => expect(store.query.status).toBe('Completed'));
  });
});
