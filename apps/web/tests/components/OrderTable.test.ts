import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { listOrdersQuerySchema, type ListOrdersQuery, type OrderDto } from '@sudu/shared';
import OrderTable from '../../src/components/orders/OrderTable.vue';
import type { LoadState } from '../../src/stores/orders.store';
import { makeOrder } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

const TODAY = '2026-12-18';
const defaultQuery = listOrdersQuerySchema.parse({});

function mountTable(
  props: Partial<{
    orders: OrderDto[];
    query: ListOrdersQuery;
    loadState: LoadState;
    canEdit: boolean;
    filtered: boolean;
  }> = {},
) {
  return mount(OrderTable, {
    props: {
      orders: [],
      query: defaultQuery,
      loadState: 'ready' as LoadState,
      canEdit: false,
      filtered: false,
      today: TODAY,
      ...props,
    },
    attachTo: document.body,
  });
}

let wrapper: ReturnType<typeof mountTable>;
afterEach(() => wrapper?.unmount());

const orders = [
  makeOrder({ id: 1, quantity: 1500, status: 'In Progress' }),
  makeOrder({
    id: 2,
    productName: 'Conveyor Belt Module CB-12',
    status: 'Completed',
    priority: null,
  }),
];

describe('OrderTable', () => {
  it('renders one row per order with order number, product, quantity, status, due date', () => {
    wrapper = mountTable({ orders });
    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);

    const first = rows[0]!.text();
    expect(first).toContain('PO-00001');
    expect(first).toContain('Hydraulic Gear Pump HP-200');
    expect(first).toContain('1,500');
    expect(first).toContain('In Progress');
    expect(first).toContain('Due tomorrow');
  });

  it('is a real data table: caption and column headers', () => {
    wrapper = mountTable({ orders });
    expect(wrapper.find('caption').text()).toContain('Production orders');
    expect(wrapper.findAll('th[scope="col"]').length).toBeGreaterThanOrEqual(6);
  });

  it('shows a first-run empty state when there are no orders at all', () => {
    wrapper = mountTable({ orders: [] });
    expect(wrapper.text()).toContain('No production orders yet');
  });

  it('offers to clear filters when filters hide every order', async () => {
    wrapper = mountTable({ orders: [], filtered: true });
    expect(wrapper.text()).toContain('No orders match your filters');

    await wrapper.get('button[data-test="clear-filters"]').trigger('click');
    expect(wrapper.emitted('clearFilters')).toHaveLength(1);
  });

  it('shows placeholder rows while the first page loads', () => {
    wrapper = mountTable({ loadState: 'loading' });
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true);
    expect(wrapper.findAll('tbody tr').length).toBeGreaterThan(0);
  });

  it('sorts by a column when its header is clicked, and marks the sorted column', async () => {
    wrapper = mountTable({
      orders,
      query: { ...defaultQuery, sortBy: 'dueDate', sortDir: 'asc' },
    });
    const dueHeader = wrapper.findAll('th').find((th) => th.text().includes('Due date'))!;
    expect(dueHeader.attributes('aria-sort')).toBe('ascending');

    await dueHeader.get('button').trigger('click');
    expect(wrapper.emitted('sort')).toEqual([['dueDate']]);
  });

  it('only shows the actions column to people who can change orders', () => {
    wrapper = mountTable({ orders, canEdit: false });
    expect(wrapper.text()).not.toContain('Actions');
    wrapper.unmount();

    wrapper = mountTable({ orders, canEdit: true });
    expect(wrapper.text()).toContain('Actions');
  });

  it.each([
    ['populated', { orders }],
    ['empty', { orders: [] }],
    ['loading', { loadState: 'loading' as LoadState }],
  ])('has no axe-core violations when %s', async (_state, props) => {
    wrapper = mountTable(props);
    await expectNoAxeViolations(wrapper.element);
  });
});
