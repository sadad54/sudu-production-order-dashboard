import type { IsoDate } from '@sudu/shared';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The calendar day on this device. Used where the user picks a date (the due-date field and its
 * `min`), so the picker never offers a day the user thinks of as "yesterday".
 */
export function localToday(now: Date = new Date()): IsoDate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * The UTC calendar day: the same "today" the server uses for overdue counts and priority.
 * Used for display, so a row never says "Due today" while the server already counts it overdue.
 */
export function utcToday(now: Date = new Date()): IsoDate {
  return now.toISOString().slice(0, 10);
}
