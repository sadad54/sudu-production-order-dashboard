import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import OrderSummaryCards from '../../src/components/orders/OrderSummaryCards.vue';
import { makeMeta } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

const meta = makeMeta({
  countsByStatus: { Pending: 17, 'In Progress': 14, Completed: 9 },
  overdueCount: 6,
});

let wrapper: ReturnType<typeof mount>;
afterEach(() => wrapper?.unmount());

const card = (label: string) => wrapper.findAll('button').find((b) => b.text().includes(label))!;

describe('OrderSummaryCards', () => {
  it('shows the total, each status and the overdue count', () => {
    wrapper = mount(OrderSummaryCards, { props: { meta } });
    const text = wrapper.text();
    for (const value of ['40', '17', '14', '9', '6']) expect(text).toContain(value);
    expect(text).toContain('Overdue');
  });

  it('filters by a status when its card is pressed, and clears with "All orders"', async () => {
    wrapper = mount(OrderSummaryCards, { props: { meta } });

    await card('Pending').trigger('click');
    await card('All orders').trigger('click');

    expect(wrapper.emitted('select')).toEqual([['Pending'], [undefined]]);
  });

  it('marks the active filter as pressed', () => {
    wrapper = mount(OrderSummaryCards, { props: { meta, activeStatus: 'Pending' } });
    expect(card('Pending').attributes('aria-pressed')).toBe('true');
    expect(card('All orders').attributes('aria-pressed')).toBe('false');
  });

  it('shows placeholders while the counts load', () => {
    wrapper = mount(OrderSummaryCards, { props: { meta: null } });
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true);
  });

  it('has no axe-core accessibility violations', async () => {
    wrapper = mount(OrderSummaryCards, { props: { meta }, attachTo: document.body });
    await expectNoAxeViolations(wrapper.element);
  });
});
