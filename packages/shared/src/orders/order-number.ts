/**
 * Human-readable order numbers ("PO-00042").
 *
 * The database key stays a plain integer; the order number is derived from it for display and
 * search, so it can never drift out of sync with the id.
 */
const ORDER_NUMBER_PREFIX = 'PO-';
const ORDER_NUMBER_MIN_DIGITS = 5;
const ORDER_NUMBER_PATTERN = /^(?:PO-?)?(\d+)$/i;

export function formatOrderNumber(id: number): string {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new RangeError(`Order id must be a positive integer, received ${id}`);
  }
  return `${ORDER_NUMBER_PREFIX}${String(id).padStart(ORDER_NUMBER_MIN_DIGITS, '0')}`;
}

/** Accepts "PO-00042", "po-42" or "42"; returns the numeric id, or null if it is not one. */
export function parseOrderNumber(input: string): number | null {
  const digits = ORDER_NUMBER_PATTERN.exec(input.trim())?.[1];
  if (digits === undefined) return null;

  const id = Number(digits);
  return Number.isSafeInteger(id) && id >= 1 ? id : null;
}
