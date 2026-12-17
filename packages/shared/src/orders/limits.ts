/**
 * Business limits used by validation on both the API and the web form, and mirrored by the
 * database CHECK constraints (which are kept as a second line of defence).
 */
export const PRODUCT_NAME_MAX_LENGTH = 120;

export const QUANTITY_MIN = 1;
/** Sanity cap to catch typing mistakes such as an extra zero or two. */
export const QUANTITY_MAX = 1_000_000;

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export const SEARCH_MAX_LENGTH = 100;

export const USERNAME_MAX_LENGTH = 50;
export const PASSWORD_MAX_LENGTH = 200;
