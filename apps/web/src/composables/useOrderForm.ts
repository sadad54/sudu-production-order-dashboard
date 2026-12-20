import { reactive, ref } from 'vue';
import {
  createOrderBodySchema,
  isBefore,
  isValidIsoDate,
  VALIDATION_MESSAGES,
  type CreateOrderInput,
} from '@sudu/shared';
import { ApiError } from '../api/http';
import { toFieldErrorMap } from '../utils/field-errors';
import { localToday } from '../utils/today';

export type OrderField = keyof CreateOrderInput;
export const ORDER_FIELDS: readonly OrderField[] = ['productName', 'quantity', 'dueDate'];

/** What the inputs hold: always text, converted only when checking or sending. */
export interface OrderFormValues {
  productName: string;
  quantity: string;
  dueDate: string;
}

const emptyValues = (): OrderFormValues => ({ productName: '', quantity: '', dueDate: '' });
const isOrderField = (field: string): field is OrderField =>
  (ORDER_FIELDS as readonly string[]).includes(field);

/**
 * State and rules for the "New order" form. It checks with the same shared schema the API uses,
 * plus "not before today" in the user's own calendar. The server still has the final word: its
 * field errors land on the same fields.
 */
export function useOrderForm(submitFn: (input: CreateOrderInput) => Promise<unknown>) {
  const values = reactive<OrderFormValues>(emptyValues());
  const errors = reactive<Partial<Record<OrderField, string>>>({});
  const submitting = ref(false);
  /** A problem that isn't about one field, e.g. the server can't be reached. */
  const formError = ref<string | null>(null);

  function check(): { input?: CreateOrderInput; problems: Partial<Record<OrderField, string>> } {
    const result = createOrderBodySchema.safeParse({
      productName: values.productName,
      quantity: values.quantity.trim() === '' ? undefined : Number(values.quantity),
      dueDate: values.dueDate,
    });
    const problems: Partial<Record<OrderField, string>> = result.success
      ? {}
      : toFieldErrorMap(result.error.issues);
    if (
      !problems.dueDate &&
      isValidIsoDate(values.dueDate) &&
      isBefore(values.dueDate, localToday())
    ) {
      problems.dueDate = VALIDATION_MESSAGES.dueDateInPast;
    }
    const valid = result.success && Object.keys(problems).length === 0;
    return { input: valid ? result.data : undefined, problems };
  }

  function setErrors(next: Partial<Record<OrderField, string>>) {
    for (const field of ORDER_FIELDS) {
      if (next[field]) errors[field] = next[field];
      else delete errors[field];
    }
  }

  /** Re-checks one field, e.g. when the user leaves it; the others keep their state. */
  function validateField(field: OrderField): void {
    const message = check().problems[field];
    if (message) errors[field] = message;
    else delete errors[field];
  }

  function reset(): void {
    Object.assign(values, emptyValues());
    setErrors({});
    formError.value = null;
  }

  /** True when the order was saved. */
  async function submit(): Promise<boolean> {
    if (submitting.value) return false;
    formError.value = null;
    const { input, problems } = check();
    setErrors(problems);
    if (!input) return false;

    submitting.value = true;
    try {
      await submitFn(input);
      reset();
      return true;
    } catch (caught) {
      const fieldErrors =
        caught instanceof ApiError
          ? Object.fromEntries(
              Object.entries(toFieldErrorMap(caught.details)).filter(([field]) =>
                isOrderField(field),
              ),
            )
          : {};
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else
        formError.value =
          caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.';
      return false;
    } finally {
      submitting.value = false;
    }
  }

  return { values, errors, submitting, formError, validateField, submit, reset };
}
