import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import PriorityBadge from '../../src/components/orders/PriorityBadge.vue';
import { makeOrder } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

const TODAY = '2026-12-18';
let wrapper: ReturnType<typeof mount>;
afterEach(() => wrapper?.unmount());

// Due tomorrow (90 urgency points) and 750 units (75 size points): score 86, High.
const order = makeOrder({ dueDate: '2026-12-19', quantity: 750 });

describe('PriorityBadge', () => {
  it('shows the level and score, and says what pressing it does', () => {
    wrapper = mount(PriorityBadge, { props: { order, today: TODAY } });
    const button = wrapper.get('button');
    expect(button.text()).toContain('High');
    expect(button.text()).toContain('86');
    expect(button.attributes('aria-expanded')).toBe('false');
    // WCAG 2.5.3 Label in Name: the visible words (High 86) appear, in order, in the accessible name.
    expect(button.attributes('aria-label')).toBeUndefined();
    expect(button.text().replace(/\s+/g, ' ').trim()).toBe('Priority High 86. Why this priority?');
  });

  it('opening it explains the score from its urgency and size points', async () => {
    wrapper = mount(PriorityBadge, { props: { order, today: TODAY }, attachTo: document.body });
    await wrapper.get('button').trigger('click');

    const panel = wrapper.get('[role="dialog"]');
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true');
    expect(panel.text()).toContain('90');
    expect(panel.text()).toContain('75');
    expect(panel.text()).toContain('Rule-based estimate: 70% due-date urgency, 30% order size.');
    expect(document.activeElement).toBe(panel.element);
  });

  it('Esc closes the explanation and returns focus to the badge', async () => {
    wrapper = mount(PriorityBadge, { props: { order, today: TODAY }, attachTo: document.body });
    await wrapper.get('button').trigger('click');

    await wrapper.get('[role="dialog"]').trigger('keydown', { key: 'Escape' });

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.get('button').element);
  });

  it('a click elsewhere on the page closes it', async () => {
    wrapper = mount(PriorityBadge, { props: { order, today: TODAY }, attachTo: document.body });
    await wrapper.get('button').trigger('click');

    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await wrapper.vm.$nextTick();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
  });

  it('completed orders have no priority, said in words rather than a bare dash', () => {
    wrapper = mount(PriorityBadge, {
      props: { order: makeOrder({ status: 'Completed', priority: null }), today: TODAY },
    });
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.text()).toContain('No priority (completed)');
  });

  it('has no axe-core violations while open', async () => {
    wrapper = mount(PriorityBadge, { props: { order, today: TODAY }, attachTo: document.body });
    await wrapper.get('button').trigger('click');
    await expectNoAxeViolations(wrapper.element);
  });
});
