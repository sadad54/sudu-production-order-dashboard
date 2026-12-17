import { addDays, daysBetween, isBefore, isValidIsoDate } from '../../src';

describe('isValidIsoDate', () => {
  it.each(['2027-02-28', '2028-02-29', '2026-12-31', '2027-01-01'])('accepts %p', (value) => {
    expect(isValidIsoDate(value)).toBe(true);
  });

  it.each([
    ['2027-02-29', 'not a leap year'],
    ['2028-02-30', 'day does not exist'],
    ['2027-13-01', 'month 13'],
    ['2027-00-10', 'month 0'],
    ['2027-1-5', 'missing zero padding'],
    ['2027-01-05T00:00', 'has a time part'],
    ['15/01/2027', 'wrong format'],
    ['', 'empty'],
  ])('rejects %p (%s)', (value) => {
    expect(isValidIsoDate(value)).toBe(false);
  });
});

describe('daysBetween', () => {
  it('counts whole days forward', () => {
    expect(daysBetween('2026-12-18', '2026-12-21')).toBe(3);
  });

  it('is negative when the second date is earlier', () => {
    expect(daysBetween('2026-12-18', '2026-12-15')).toBe(-3);
  });

  it('is zero for the same date', () => {
    expect(daysBetween('2026-12-18', '2026-12-18')).toBe(0);
  });

  it('is unaffected by daylight-saving changes', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
    expect(daysBetween('2027-10-30', '2027-11-01')).toBe(2);
  });

  it('crosses year boundaries', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });

  it('throws a RangeError for an invalid date', () => {
    expect(() => daysBetween('2026-02-30', '2026-03-01')).toThrow(RangeError);
  });
});

describe('isBefore', () => {
  it('is true when the first date is earlier', () => {
    expect(isBefore('2026-12-17', '2026-12-18')).toBe(true);
  });

  it('is false for the same date', () => {
    expect(isBefore('2026-12-18', '2026-12-18')).toBe(false);
  });

  it('is false when the first date is later', () => {
    expect(isBefore('2027-01-01', '2026-12-31')).toBe(false);
  });
});

describe('addDays', () => {
  it('rolls over month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('subtracts with a negative offset', () => {
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('handles leap days', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});
