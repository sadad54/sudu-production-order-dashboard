import type { ZodType } from 'zod';
import {
  VALIDATION_MESSAGES,
  createOrderBodySchema,
  defaultSortDirection,
  listOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStatusBodySchema,
} from '../../src';

/** Parses and returns the first issue's field path and message, failing the test if it parses. */
function firstIssue(schema: ZodType, input: unknown): { field: string; message: string } {
  const result = schema.safeParse(input);
  if (result.success) throw new Error(`Expected ${JSON.stringify(input)} to be rejected`);
  const issue = result.error.issues[0]!;
  return { field: issue.path.join('.'), message: issue.message };
}

const validOrder = { productName: 'Hydraulic Pump', quantity: 100, dueDate: '2027-01-15' };

describe('createOrderBodySchema', () => {
  it('accepts a valid order and trims the product name', () => {
    const parsed = createOrderBodySchema.parse({
      ...validOrder,
      productName: '  Hydraulic Pump  ',
    });
    expect(parsed).toEqual(validOrder);
  });

  it('accepts the boundary values', () => {
    expect(
      createOrderBodySchema.safeParse({ ...validOrder, productName: 'x'.repeat(120), quantity: 1 })
        .success,
    ).toBe(true);
    expect(createOrderBodySchema.safeParse({ ...validOrder, quantity: 1_000_000 }).success).toBe(
      true,
    );
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['whitespace-only', '   '],
  ])('rejects a %s product name', (_label, productName) => {
    expect(firstIssue(createOrderBodySchema, { ...validOrder, productName })).toEqual({
      field: 'productName',
      message: VALIDATION_MESSAGES.productNameRequired,
    });
  });

  it('rejects a 121-character product name', () => {
    expect(
      firstIssue(createOrderBodySchema, { ...validOrder, productName: 'x'.repeat(121) }),
    ).toEqual({ field: 'productName', message: VALIDATION_MESSAGES.productNameTooLong });
  });

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['a fraction', 1.5],
    ['a numeric string', '10'],
    ['NaN', Number.NaN],
  ])('rejects a quantity that is %s', (_label, quantity) => {
    expect(firstIssue(createOrderBodySchema, { ...validOrder, quantity })).toEqual({
      field: 'quantity',
      message: VALIDATION_MESSAGES.quantityWholeNumber,
    });
  });

  it('asks for a quantity when it is missing', () => {
    expect(firstIssue(createOrderBodySchema, { ...validOrder, quantity: undefined })).toEqual({
      field: 'quantity',
      message: VALIDATION_MESSAGES.quantityRequired,
    });
  });

  it('rejects a quantity above the cap', () => {
    expect(firstIssue(createOrderBodySchema, { ...validOrder, quantity: 1_000_001 })).toEqual({
      field: 'quantity',
      message: VALIDATION_MESSAGES.quantityTooLarge,
    });
  });

  it.each(['2027-02-30', '15/01/2027', '2027-01-15T00:00:00Z'])(
    'rejects due date %p',
    (dueDate) => {
      expect(firstIssue(createOrderBodySchema, { ...validOrder, dueDate })).toEqual({
        field: 'dueDate',
        message: VALIDATION_MESSAGES.dueDateInvalid,
      });
    },
  );

  it.each(['', undefined])('asks for a due date when it is %p', (dueDate) => {
    const result = createOrderBodySchema.safeParse({ ...validOrder, dueDate });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      VALIDATION_MESSAGES.dueDateRequired,
    ]);
  });

  it('rejects unknown fields so a client cannot choose the initial status', () => {
    const result = createOrderBodySchema.safeParse({ ...validOrder, status: 'Completed' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ code: 'unrecognized_keys', keys: ['status'] });
  });
});

describe('updateOrderStatusBodySchema', () => {
  it.each(['Pending', 'In Progress', 'Completed'])('accepts %p', (status) => {
    expect(updateOrderStatusBodySchema.parse({ status })).toEqual({ status });
  });

  it.each(['Done', 'pending', '', undefined])('rejects status %p', (status) => {
    expect(firstIssue(updateOrderStatusBodySchema, { status })).toEqual({
      field: 'status',
      message: VALIDATION_MESSAGES.statusInvalid,
    });
  });

  it('rejects unknown fields', () => {
    expect(updateOrderStatusBodySchema.safeParse({ status: 'Pending', quantity: 5 }).success).toBe(
      false,
    );
  });
});

describe('orderIdParamSchema', () => {
  it('converts a numeric string to a number', () => {
    expect(orderIdParamSchema.parse({ id: '7' })).toEqual({ id: 7 });
  });

  it.each(['abc', '0', '-1', '1.5', '', '007', '99999999999999999999'])('rejects id %p', (id) => {
    expect(firstIssue(orderIdParamSchema, { id })).toEqual({
      field: 'id',
      message: VALIDATION_MESSAGES.orderIdInvalid,
    });
  });
});

describe('listOrdersQuerySchema', () => {
  it('applies defaults to an empty query', () => {
    expect(listOrdersQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 10,
      sortBy: 'priority',
      sortDir: 'desc',
    });
  });

  it('converts numeric strings from the URL', () => {
    expect(listOrdersQuerySchema.parse({ page: '2', pageSize: '25' })).toMatchObject({
      page: 2,
      pageSize: 25,
    });
  });

  it('keeps a valid status filter and trimmed search', () => {
    expect(listOrdersQuerySchema.parse({ status: 'In Progress', search: '  pump ' })).toMatchObject(
      { status: 'In Progress', search: 'pump' },
    );
  });

  it('drops a blank search', () => {
    expect(listOrdersQuerySchema.parse({ search: '   ' }).search).toBeUndefined();
  });

  it.each([
    ['dueDate', 'asc'],
    ['quantity', 'asc'],
    ['productName', 'asc'],
    ['createdAt', 'desc'],
    ['priority', 'desc'],
  ] as const)('defaults sortDir for %s to %s', (sortBy, expected) => {
    expect(listOrdersQuerySchema.parse({ sortBy }).sortDir).toBe(expected);
    expect(defaultSortDirection(sortBy)).toBe(expected);
  });

  it('keeps an explicit sortDir', () => {
    expect(listOrdersQuerySchema.parse({ sortBy: 'dueDate', sortDir: 'desc' }).sortDir).toBe(
      'desc',
    );
  });

  it.each([
    ['page', { page: '0' }],
    ['page', { page: 'abc' }],
    ['pageSize', { pageSize: '101' }],
    ['pageSize', { pageSize: '0' }],
    ['status', { status: 'Done' }],
    ['sortBy', { sortBy: 'id; DROP TABLE orders' }],
    ['sortDir', { sortDir: 'sideways' }],
    ['search', { search: 'x'.repeat(101) }],
  ])('rejects an invalid %s', (field, query) => {
    expect(firstIssue(listOrdersQuerySchema, query).field).toBe(field);
  });

  it('rejects unknown query parameters', () => {
    expect(listOrdersQuerySchema.safeParse({ foo: 'bar' }).success).toBe(false);
  });
});
