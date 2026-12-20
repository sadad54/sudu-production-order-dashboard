import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import OrderStatusActions from '../../src/components/orders/OrderStatusActions.vue';
import { makeOrder } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

let wrapper: ReturnType<typeof mount>;
afterEach(() => wrapper?.unmount());

const visibleButtons = () =>
  wrapper.findAll('.actions > button').map((b) => [b.text(), b.attributes('aria-label')]);

describe('OrderStatusActions', () => {
  it('a pending order can only be started', () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'Pending' }), busy: false },
    });
    expect(visibleButtons()).toEqual([['Start', 'Start PO-00001']]);
  });

  it('an order in progress can be completed or moved back', () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'In Progress' }), busy: false },
    });
    expect(visibleButtons().map(([text]) => text)).toEqual(['Complete', 'Move back to Pending']);
  });

  it('a completed order has no actions', () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'Completed' }), busy: false },
    });
    expect(wrapper.findAll('button')).toHaveLength(0);
    expect(wrapper.text()).toContain('No actions');
  });

  it('Start takes effect straight away', async () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'Pending' }), busy: false },
    });
    await wrapper.get('.actions > button').trigger('click');
    expect(wrapper.emitted('change')).toEqual([['In Progress']]);
  });

  it('Complete asks first, because it cannot be undone', async () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'In Progress' }), busy: false },
      attachTo: document.body,
    });
    await wrapper.get('button[aria-label="Complete PO-00001"]').trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();

    const dialog = wrapper.get('dialog');
    expect(dialog.text()).toContain("can't be reopened");
    await dialog.get('button[data-test="confirm"]').trigger('click');
    await flushPromises();

    expect(wrapper.emitted('change')).toEqual([['Completed']]);
    expect(wrapper.find('dialog').exists()).toBe(false);
  });

  it('cancelling the confirmation changes nothing', async () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'In Progress' }), busy: false },
      attachTo: document.body,
    });
    await wrapper.get('button[aria-label="Complete PO-00001"]').trigger('click');
    await wrapper.get('dialog button[data-test="cancel"]').trigger('click');
    await flushPromises();

    expect(wrapper.emitted('change')).toBeUndefined();
    expect(wrapper.find('dialog').exists()).toBe(false);
  });

  it('while saving, its buttons are disabled and say so', () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'Pending' }), busy: true },
    });
    const button = wrapper.get('.actions > button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.attributes('aria-busy')).toBe('true');
  });

  it('has no axe-core violations with the confirmation open', async () => {
    wrapper = mount(OrderStatusActions, {
      props: { order: makeOrder({ status: 'In Progress' }), busy: false },
      attachTo: document.body,
    });
    await wrapper.get('button[aria-label="Complete PO-00001"]').trigger('click');
    await expectNoAxeViolations(wrapper.element);
  });
});
