import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OrderToolbar from '../../src/components/orders/OrderToolbar.vue';
import { expectNoAxeViolations } from '../helpers/axe';

const baseProps = { search: undefined, sortBy: 'priority', sortDir: 'desc' } as const;
let wrapper: ReturnType<typeof mount>;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  wrapper?.unmount();
  vi.useRealTimers();
});

describe('OrderToolbar', () => {
  it('waits for typing to pause before searching', async () => {
    wrapper = mount(OrderToolbar, { props: baseProps });
    const input = wrapper.get('input[type="search"]');

    await input.setValue('pu');
    await input.setValue('pump');
    expect(wrapper.emitted('change')).toBeUndefined();

    vi.advanceTimersByTime(300);
    expect(wrapper.emitted('change')).toEqual([[{ search: 'pump' }]]);
  });

  it('searches straight away on Enter', async () => {
    wrapper = mount(OrderToolbar, { props: baseProps });
    const input = wrapper.get('input[type="search"]');
    await input.setValue('PO-00042');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('change')).toEqual([[{ search: 'PO-00042' }]]);
  });

  it('"/" jumps to the search box, but not while typing in another field', async () => {
    wrapper = mount(OrderToolbar, { props: baseProps, attachTo: document.body });
    const input = wrapper.get('input[type="search"]').element;

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    expect(document.activeElement).toBe(input);

    const other = document.createElement('input');
    document.body.append(other);
    other.focus();
    other.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    expect(document.activeElement).toBe(other);
    other.remove();
  });

  it('choosing a sort field uses that field’s natural direction', async () => {
    wrapper = mount(OrderToolbar, { props: baseProps });
    await wrapper.get('select').setValue('dueDate');
    expect(wrapper.emitted('change')).toEqual([[{ sortBy: 'dueDate', sortDir: 'asc' }]]);
  });

  it('the direction button flips the order and says which way it sorts', async () => {
    wrapper = mount(OrderToolbar, { props: baseProps });
    const toggle = wrapper.get('button[data-test="sort-direction"]');
    expect(toggle.attributes('aria-label')).toBe('Sorted high to low. Switch to low to high');

    await toggle.trigger('click');
    expect(wrapper.emitted('change')).toEqual([[{ sortDir: 'asc' }]]);
  });

  it('has no axe-core accessibility violations', async () => {
    vi.useRealTimers();
    wrapper = mount(OrderToolbar, { props: baseProps, attachTo: document.body });
    await expectNoAxeViolations(wrapper.element);
  });
});
