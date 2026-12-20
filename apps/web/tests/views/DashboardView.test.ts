import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';
import type { UserDto } from '@sudu/shared';
import App from '../../src/App.vue';
import { ordersApi } from '../../src/api/client';
import { ApiError } from '../../src/api/http';
import { useToasts } from '../../src/composables/useToasts';
import { createAppRouter } from '../../src/router';
import { useAuthStore } from '../../src/stores/auth.store';
import { listResponse, makeOrder } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

vi.mock('../../src/api/client', () => import('../helpers/api-client-mock'));

const MANAGER: UserDto = { id: 1, username: 'manager', role: 'manager' };
const VIEWER: UserDto = { id: 2, username: 'viewer', role: 'viewer' };
const ORDERS = [
  makeOrder({ id: 1, status: 'Pending' }),
  makeOrder({ id: 2, status: 'In Progress', productName: 'Conveyor Belt Module CB-12' }),
];

let wrapper: ReturnType<typeof mount>;

async function mountDashboard(user: UserDto) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useAuthStore().user = user;
  const router = createAppRouter(createMemoryHistory());
  await router.push('/');
  wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
  await flushPromises();
  await vi.waitFor(() => expect(wrapper.text()).toContain('PO-00001'));
}

beforeEach(() => {
  vi.mocked(ordersApi.list)
    .mockReset()
    .mockResolvedValue(
      listResponse(ORDERS, { countsByStatus: { Pending: 1, 'In Progress': 1, Completed: 0 } }),
    );
  vi.mocked(ordersApi.create).mockReset();
  vi.mocked(ordersApi.updateStatus).mockReset();
});
afterEach(() => {
  wrapper?.unmount();
  useToasts().clear();
});

describe('DashboardView', () => {
  it('a viewer can look but sees no way to create or change orders', async () => {
    await mountDashboard(VIEWER);
    expect(wrapper.text()).toContain('View-only access');
    expect(wrapper.text()).not.toContain('New order');
    expect(wrapper.find('button[aria-label="Start PO-00001"]').exists()).toBe(false);
  });

  it('a manager can create orders and change their status', async () => {
    await mountDashboard(MANAGER);
    expect(wrapper.find('button[data-test="new-order"]').exists()).toBe(true);
    expect(wrapper.find('button[aria-label="Start PO-00001"]').exists()).toBe(true);
  });

  it('pressing a summary card filters the list by that status', async () => {
    await mountDashboard(MANAGER);
    const pending = wrapper.findAll('.summary button').find((b) => b.text().includes('Pending'))!;
    await pending.trigger('click');
    await flushPromises();
    expect(vi.mocked(ordersApi.list).mock.calls.at(-1)?.[0]).toMatchObject({
      status: 'Pending',
      page: 1,
    });
  });

  it('on 409 shows conflict message and refetches', async () => {
    await mountDashboard(MANAGER);
    vi.mocked(ordersApi.updateStatus).mockRejectedValue(
      new ApiError(409, 'INVALID_STATUS_TRANSITION', 'changed by someone else'),
    );
    const callsBefore = vi.mocked(ordersApi.list).mock.calls.length;

    await wrapper.get('button[aria-label="Start PO-00001"]').trigger('click');
    await flushPromises();

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'This order was changed by someone else. The list has been refreshed.',
    );
    expect(vi.mocked(ordersApi.list).mock.calls.length).toBe(callsBefore + 1);
  });

  it('after a status change, focus moves to the order’s next action instead of being lost', async () => {
    await mountDashboard(MANAGER);
    vi.mocked(ordersApi.updateStatus).mockResolvedValue(
      makeOrder({ id: 1, status: 'In Progress' }),
    );
    vi.mocked(ordersApi.list).mockResolvedValue(
      listResponse([makeOrder({ id: 1, status: 'In Progress' }), ORDERS[1]!]),
    );

    await wrapper.get('button[aria-label="Start PO-00001"]').trigger('click');
    await flushPromises();

    expect(document.activeElement?.getAttribute('aria-label')).toBe('Complete PO-00001');
  });

  it('changing page brings the top of the list back into view', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.mocked(ordersApi.list).mockResolvedValue(listResponse(ORDERS, { total: 25, totalPages: 3 }));
    await mountDashboard(MANAGER);

    await wrapper.get('button[aria-label="Page 2"]').trigger('click');
    await flushPromises();

    expect(scrollIntoView).toHaveBeenCalled();
  });

  it('a successful status change is confirmed politely', async () => {
    await mountDashboard(MANAGER);
    vi.mocked(ordersApi.updateStatus).mockResolvedValue(
      makeOrder({ id: 1, status: 'In Progress' }),
    );

    await wrapper.get('button[aria-label="Start PO-00001"]').trigger('click');
    await flushPromises();

    expect(wrapper.get('[aria-live="polite"]').text()).toContain('PO-00001 is now In Progress');
  });

  it('a successful create announces the new order number', async () => {
    await mountDashboard(MANAGER);
    vi.mocked(ordersApi.create).mockResolvedValue(makeOrder({ id: 41 }));

    await wrapper.get('button[data-test="new-order"]').trigger('click');
    await flushPromises();
    await wrapper.get('#order-product').setValue('Gear Pump');
    await wrapper.get('#order-quantity').setValue('25');
    await wrapper.get('#order-due').setValue('2099-01-01');
    await wrapper.get('dialog form').trigger('submit');
    await flushPromises();

    expect(wrapper.get('[aria-live="polite"]').text()).toContain('Order PO-00041 created');
  });

  it('when the list fails to load it explains and offers a retry', async () => {
    vi.mocked(ordersApi.list).mockRejectedValueOnce(
      new ApiError(0, 'NETWORK_ERROR', "Can't reach the server"),
    );
    const pinia = createPinia();
    setActivePinia(pinia);
    useAuthStore().user = MANAGER;
    const router = createAppRouter(createMemoryHistory());
    await router.push('/');
    wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
    await vi.waitFor(() => expect(wrapper.text()).toContain("Can't reach the server"));

    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Try again'))!
      .trigger('click');
    await vi.waitFor(() => expect(wrapper.text()).toContain('PO-00001'));
  });

  it('has no axe-core accessibility violations', async () => {
    await mountDashboard(MANAGER);
    await expectNoAxeViolations(wrapper.element);
  });
});
