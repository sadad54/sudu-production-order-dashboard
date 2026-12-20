import { z } from 'zod';
import { isValidIsoDate } from '../dates/iso-date';
import { VALIDATION_MESSAGES as MSG } from '../validation/messages';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  PRODUCT_NAME_MAX_LENGTH,
  QUANTITY_MAX,
  QUANTITY_MIN,
  SEARCH_MAX_LENGTH,
} from './limits';
import { ORDER_STATUSES } from './order-status';
import {
  DEFAULT_SORT_FIELD,
  SORT_DIRECTIONS,
  SORTABLE_FIELDS,
  defaultSortDirection,
} from './sorting';

/*
 * Request schemas shared by the API (authoritative validation) and the web form (instant
 * feedback). Each schema is the single definition of its rules and, through z.infer, of its type.
 * Body schemas are strict: unknown fields are rejected rather than silently ignored.
 */

const productName = z
  .string({ error: MSG.productNameRequired })
  .trim()
  .min(1, { error: MSG.productNameRequired })
  .max(PRODUCT_NAME_MAX_LENGTH, { error: MSG.productNameTooLong });

/** A missing value gets 'enter a quantity'; a wrong one gets told what a valid one looks like. */
const quantity = z
  .number({
    error: (issue) => (issue.input === undefined ? MSG.quantityRequired : MSG.quantityWholeNumber),
  })
  .int({ error: MSG.quantityWholeNumber })
  .min(QUANTITY_MIN, { error: MSG.quantityWholeNumber })
  .max(QUANTITY_MAX, { error: MSG.quantityTooLarge });

const isoDate = z
  .string({
    error: (issue) => (issue.input === undefined ? MSG.dueDateRequired : MSG.dueDateInvalid),
  })
  .min(1, { error: MSG.dueDateRequired, abort: true })
  .refine(isValidIsoDate, { error: MSG.dueDateInvalid });

const orderStatus = z.enum(ORDER_STATUSES, { error: MSG.statusInvalid });

export const createOrderBodySchema = z.strictObject({
  productName,
  quantity,
  dueDate: isoDate,
});
export type CreateOrderInput = z.infer<typeof createOrderBodySchema>;

export const updateOrderStatusBodySchema = z.strictObject({ status: orderStatus });
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusBodySchema>;

/** Route parameter: a positive integer without leading zeros, e.g. "/api/orders/42". */
export const orderIdParamSchema = z.strictObject({
  id: z
    .string({ error: MSG.orderIdInvalid })
    .regex(/^[1-9]\d*$/, { error: MSG.orderIdInvalid })
    .transform(Number)
    .refine(Number.isSafeInteger, { error: MSG.orderIdInvalid }),
});
export type OrderIdParam = z.infer<typeof orderIdParamSchema>;

/** Query string values arrive as text, so numbers are coerced before being range-checked. */
export const listOrdersQuerySchema = z
  .strictObject({
    page: z.coerce
      .number({ error: MSG.pageInvalid })
      .int({ error: MSG.pageInvalid })
      .min(1, { error: MSG.pageInvalid })
      .default(1),
    pageSize: z.coerce
      .number({ error: MSG.pageSizeInvalid })
      .int({ error: MSG.pageSizeInvalid })
      .min(1, { error: MSG.pageSizeInvalid })
      .max(MAX_PAGE_SIZE, { error: MSG.pageSizeInvalid })
      .default(DEFAULT_PAGE_SIZE),
    status: orderStatus.optional(),
    search: z
      .string()
      .trim()
      .max(SEARCH_MAX_LENGTH, { error: MSG.searchTooLong })
      .optional()
      .transform((value) => value || undefined),
    sortBy: z.enum(SORTABLE_FIELDS, { error: MSG.sortByInvalid }).default(DEFAULT_SORT_FIELD),
    sortDir: z.enum(SORT_DIRECTIONS, { error: MSG.sortDirInvalid }).optional(),
  })
  .transform((query) => ({
    ...query,
    sortDir: query.sortDir ?? defaultSortDirection(query.sortBy),
  }));
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
