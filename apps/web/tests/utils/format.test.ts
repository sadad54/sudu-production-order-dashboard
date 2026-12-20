import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDueDate, formatQuantity } from '../../src/utils/format';
import { localToday, utcToday } from '../../src/utils/today';

const TODAY = '2026-12-18';

describe('formatDueDate', () => {
  it('describes a future date in human terms', () => {
    expect(formatDueDate('2026-12-21', TODAY, 'en-GB')).toEqual({
      absolute: '21 Dec 2026',
      relative: 'Due in 3 days',
      isOverdue: false,
    });
  });

  it.each([
    ['2026-12-16', 'Overdue by 2 days'],
    ['2026-12-17', 'Overdue by 1 day'],
  ])('flags %s as overdue', (dueDate, relative) => {
    expect(formatDueDate(dueDate, TODAY, 'en-GB')).toMatchObject({ relative, isOverdue: true });
  });

  it.each([
    [TODAY, 'Due today'],
    ['2026-12-19', 'Due tomorrow'],
  ])('says %s is %s', (dueDate, relative) => {
    expect(formatDueDate(dueDate, TODAY, 'en-GB').relative).toBe(relative);
  });

  it('keeps the relative wording in English, like the rest of the interface', () => {
    expect(formatDueDate('2026-12-21', TODAY, 'de-DE').relative).toBe('Due in 3 days');
  });

  it('never shifts the day because of the time zone', () => {
    expect(formatDueDate('2027-01-01', TODAY, 'en-US').absolute).toBe('Jan 1, 2027');
  });
});

describe('formatQuantity', () => {
  it('groups thousands for the locale', () => {
    expect(formatQuantity(1500, 'en-GB')).toBe('1,500');
  });
});

describe('today helpers', () => {
  afterEach(() => vi.useRealTimers());

  it('localToday uses the calendar day on this device', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 23, 30)); // 18 Dec, 23:30 local time
    expect(localToday()).toBe('2026-12-18');
  });

  it('utcToday uses the UTC calendar day, the same "today" the server uses', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T23:30:00.000Z'));
    expect(utcToday()).toBe('2026-12-18');
  });
});
