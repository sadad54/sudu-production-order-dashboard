import { formatOrderNumber, parseOrderNumber } from '../../src';

describe('formatOrderNumber', () => {
  it('pads ids to five digits with a PO- prefix', () => {
    expect(formatOrderNumber(42)).toBe('PO-00042');
  });

  it('does not truncate ids longer than five digits', () => {
    expect(formatOrderNumber(123456)).toBe('PO-123456');
  });

  it.each([0, -1, 1.5, Number.NaN])('throws a RangeError for invalid id %p', (id) => {
    expect(() => formatOrderNumber(id)).toThrow(RangeError);
  });
});

describe('parseOrderNumber', () => {
  it.each([
    ['PO-00042', 42],
    ['po-42', 42],
    [' 42 ', 42],
    ['PO-123456', 123456],
  ])('parses %p as %p', (input, expected) => {
    expect(parseOrderNumber(input)).toBe(expected);
  });

  it.each(['PO-', 'abc', '0', '-5', '', 'PO-00042x', '4 2', '99999999999999999999'])(
    'returns null for %p',
    (input) => {
      expect(parseOrderNumber(input)).toBeNull();
    },
  );

  it('round-trips with formatOrderNumber', () => {
    expect(parseOrderNumber(formatOrderNumber(7))).toBe(7);
  });
});
