import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/api/http';
import { useOrderForm } from '../../src/composables/useOrderForm';
import { deferred } from '../helpers/fixtures';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 18, 10, 0)); // 18 Dec 2026, local time
});
afterEach(() => vi.useRealTimers());

function fill(form: ReturnType<typeof useOrderForm>, values: Partial<typeof form.values>) {
  Object.assign(form.values, {
    productName: 'Gear Pump',
    quantity: '10',
    dueDate: '2026-12-20',
    ...values,
  });
}

describe('useOrderForm', () => {
  it('an empty submit shows all three problems and sends nothing', async () => {
    const submitFn = vi.fn();
    const form = useOrderForm(submitFn);

    expect(await form.submit()).toBe(false);

    expect(Object.keys(form.errors).sort()).toEqual(['dueDate', 'productName', 'quantity']);
    expect(submitFn).not.toHaveBeenCalled();
  });

  it('says what is missing when fields are left empty', async () => {
    const form = useOrderForm(vi.fn());
    await form.submit();
    expect(form.errors).toEqual({
      productName: 'Enter a product name',
      quantity: 'Enter a quantity',
      dueDate: 'Enter a due date',
    });
  });

  it('rejects a fractional quantity with a plain message', async () => {
    const form = useOrderForm(vi.fn());
    fill(form, { quantity: '1.5' });
    await form.submit();
    expect(form.errors.quantity).toBe('Enter a whole number of at least 1');
  });

  it('rejects a due date before today', async () => {
    const form = useOrderForm(vi.fn());
    fill(form, { dueDate: '2026-12-17' });
    await form.submit();
    expect(form.errors.dueDate).toBe('Due date cannot be in the past');
  });

  it('accepts today, and sends trimmed, typed values', async () => {
    const submitFn = vi.fn().mockResolvedValue(undefined);
    const form = useOrderForm(submitFn);
    fill(form, { productName: '  Gear Pump  ', quantity: '1500', dueDate: '2026-12-18' });

    expect(await form.submit()).toBe(true);
    expect(submitFn).toHaveBeenCalledWith({
      productName: 'Gear Pump',
      quantity: 1500,
      dueDate: '2026-12-18',
    });
    expect(form.values.productName).toBe(''); // reset after success
  });

  it('checks one field on its own, e.g. when leaving it', () => {
    const form = useOrderForm(vi.fn());
    form.validateField('productName');
    expect(form.errors).toEqual({ productName: 'Enter a product name' });

    form.values.productName = 'Pump';
    form.validateField('productName');
    expect(form.errors.productName).toBeUndefined();
  });

  it('maps server field errors onto form fields', async () => {
    const submitFn = vi
      .fn()
      .mockRejectedValue(
        new ApiError(400, 'VALIDATION_ERROR', 'Invalid request', [
          { field: 'dueDate', message: 'Due date cannot be in the past' },
        ]),
      );
    const form = useOrderForm(submitFn);
    fill(form, {});

    expect(await form.submit()).toBe(false);
    expect(form.errors.dueDate).toBe('Due date cannot be in the past');
    expect(form.formError.value).toBeNull();
  });

  it('shows other failures as a message for the whole form, keeping what was typed', async () => {
    const form = useOrderForm(
      vi.fn().mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', "Can't reach the server")),
    );
    fill(form, {});

    expect(await form.submit()).toBe(false);
    expect(form.formError.value).toBe("Can't reach the server");
    expect(form.values.productName).toBe('Gear Pump');
  });

  it('ignores a second submit while the first is still saving', async () => {
    const saving = deferred<void>();
    const submitFn = vi.fn().mockReturnValue(saving.promise);
    const form = useOrderForm(submitFn);
    fill(form, {});

    const first = form.submit();
    expect(form.submitting.value).toBe(true);
    expect(await form.submit()).toBe(false);
    saving.resolve();
    await first;

    expect(submitFn).toHaveBeenCalledTimes(1);
    expect(form.submitting.value).toBe(false);
  });
});
