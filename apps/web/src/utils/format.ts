import { daysBetween, type IsoDate } from '@sudu/shared';

export interface DueDateText {
  /** The date itself, e.g. "21 Dec 2026". */
  absolute: string;
  /** How it relates to today, e.g. "in 3 days" or "Overdue by 2 days". */
  relative: string;
  isOverdue: boolean;
}

/** Parses an ISO date as a UTC midnight so formatting never moves it to the previous day. */
const toUtcDate = (date: IsoDate) => new Date(`${date}T00:00:00.000Z`);

export function formatDueDate(dueDate: IsoDate, today: IsoDate, locale?: string): DueDateText {
  const absolute = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(toUtcDate(dueDate));

  const days = daysBetween(today, dueDate);
  if (days < 0) {
    const late = Math.abs(days);
    return {
      absolute,
      relative: `Overdue by ${late} ${late === 1 ? 'day' : 'days'}`,
      isOverdue: true,
    };
  }
  // The words stay English to match the rest of the interface; the date itself follows the locale.
  const relative =
    days === 0
      ? 'Due today'
      : `Due ${new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(days, 'day')}`;
  return { absolute, relative, isOverdue: false };
}

export function formatQuantity(quantity: number, locale?: string): string {
  return new Intl.NumberFormat(locale).format(quantity);
}
