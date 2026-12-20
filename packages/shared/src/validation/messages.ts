import { ORDER_STATUSES } from '../orders/order-status';
import { SORT_DIRECTIONS, SORTABLE_FIELDS } from '../orders/sorting';
import {
  MAX_PAGE_SIZE,
  PRODUCT_NAME_MAX_LENGTH,
  QUANTITY_MAX,
  SEARCH_MAX_LENGTH,
} from '../orders/limits';

const listOf = (values: readonly string[]): string => values.join(', ');

/**
 * Every user-facing validation message in one place. The API returns these in error details and
 * the web form shows the same text, so users see identical wording wherever a rule is enforced.
 * Messages say how to fix the problem, not just what is wrong.
 */
export const VALIDATION_MESSAGES = {
  productNameRequired: 'Enter a product name',
  productNameTooLong: `Product name must be ${PRODUCT_NAME_MAX_LENGTH} characters or fewer`,
  quantityRequired: 'Enter a quantity',
  quantityWholeNumber: 'Enter a whole number of at least 1',
  quantityTooLarge: `Quantity cannot be more than ${QUANTITY_MAX.toLocaleString('en-US')}`,
  dueDateRequired: 'Enter a due date',
  dueDateInvalid: 'Enter a valid date (YYYY-MM-DD)',
  dueDateInPast: 'Due date cannot be in the past',
  statusInvalid: `Status must be one of: ${listOf(ORDER_STATUSES)}`,
  orderIdInvalid: 'Order id must be a positive whole number',
  pageInvalid: 'Page must be a whole number of at least 1',
  pageSizeInvalid: `Page size must be a whole number from 1 to ${MAX_PAGE_SIZE}`,
  searchTooLong: `Search must be ${SEARCH_MAX_LENGTH} characters or fewer`,
  sortByInvalid: `Sort field must be one of: ${listOf(SORTABLE_FIELDS)}`,
  sortDirInvalid: `Sort direction must be one of: ${listOf(SORT_DIRECTIONS)}`,
  usernameRequired: 'Enter your username',
  passwordRequired: 'Enter your password',
} as const;
