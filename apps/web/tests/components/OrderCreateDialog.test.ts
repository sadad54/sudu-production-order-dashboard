import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OrderCreateDialog from '../../src/components/orders/OrderCreateDialog.vue';
import { ApiError } from '../../src/api/http';
import { makeOrder } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

let wrapper: ReturnType<typeof mount<typeof OrderCreateDialog>>;
let trigger: HTMLButtonElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 18, 10, 0));
  trigger = document.createElement('button');
  trigger.textContent = 'New order';
  document.body.append(trigger);
});
afterEach(() => {
  wrapper?.unmount();
  trigger.remove();
  vi.useRealTimers();
});

async function openDialog(submit = vi.fn().mockResolvedValue(makeOrder({ id: 41 }))) {
  wrapper = mount(OrderCreateDialog, { props: { submit }, attachTo: document.body });
  trigger.focus();
  wrapper.vm.open();
  await flushPromises();
  return submit;
}

async function fillValid() {
  await wrapper.get('#order-product').setValue('Gear Pump');
  await wrapper.get('#order-quantity').setValue('25');
  await wrapper.get('#order-due').setValue('2026-12-30');
}

describe('OrderCreateDialog', () => {
  it('opens as a labelled modal dialog with the first field focused', async () => {
    await openDialog();
    const dialog = wrapper.get('dialog');
    expect(dialog.attributes('open')).toBeDefined();
    expect(dialog.attributes('aria-labelledby')).toBeTruthy();
    expect(document.activeElement?.id).toBe('order-product');
  });

  it('helps entry: numeric keypad for quantity and no past dates in the picker', async () => {
    await openDialog();
    expect(wrapper.get('#order-quantity').attributes('inputmode')).toBe('numeric');
    expect(wrapper.get('#order-due').attributes('min')).toBe('2026-12-18');
  });

  it('an empty submit lists every problem with links to the fields', async () => {
    const submit = await openDialog();
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    const summary = wrapper.get('[data-test="error-summary"]');
    expect(summary.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '#order-product',
      '#order-quantity',
      '#order-due',
    ]);
    expect(document.activeElement).toBe(summary.element);
    expect(wrapper.get('#order-quantity').attributes('aria-invalid')).toBe('true');
    expect(submit).not.toHaveBeenCalled();
  });

  it('a valid submit creates the order, closes, and returns focus to the trigger', async () => {
    const submit = await openDialog();
    await fillValid();
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(submit).toHaveBeenCalledWith({
      productName: 'Gear Pump',
      quantity: 25,
      dueDate: '2026-12-30',
    });
    expect(wrapper.emitted('created')?.[0]?.[0]).toMatchObject({ orderNumber: 'PO-00041' });
    expect(wrapper.get('dialog').attributes('open')).toBeUndefined();
    expect(document.activeElement).toBe(trigger);
  });

  it('shows a server-side field error next to its field', async () => {
    await openDialog(
      vi
        .fn()
        .mockRejectedValue(
          new ApiError(400, 'VALIDATION_ERROR', 'Invalid request', [
            { field: 'dueDate', message: 'Due date cannot be in the past' },
          ]),
        ),
    );
    await fillValid();
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(wrapper.get('#order-due-error').text()).toBe('Due date cannot be in the past');
    expect(wrapper.get('dialog').attributes('open')).toBeDefined();
  });

  it('Cancel closes without saving', async () => {
    const submit = await openDialog();
    await wrapper.get('button[data-test="cancel"]').trigger('click');
    expect(wrapper.get('dialog').attributes('open')).toBeUndefined();
    expect(submit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);
  });

  it('opening again starts with a clean form', async () => {
    await openDialog();
    await wrapper.get('#order-product').setValue('Half typed');
    await wrapper.get('form').trigger('submit');
    await wrapper.get('button[data-test="cancel"]').trigger('click');

    wrapper.vm.open();
    await flushPromises();
    expect((wrapper.get('#order-product').element as HTMLInputElement).value).toBe('');
    expect(wrapper.find('[data-test="error-summary"]').exists()).toBe(false);
  });

  it('has no axe-core violations while open with errors', async () => {
    await openDialog();
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    await expectNoAxeViolations(wrapper.element);
  });
});
