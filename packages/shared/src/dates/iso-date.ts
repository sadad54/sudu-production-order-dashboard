/**
 * Calendar-date helpers for due dates.
 *
 * Due dates are plain calendar dates ("YYYY-MM-DD"), not moments in time. All arithmetic is done
 * on UTC midnights, so results never depend on the machine's time zone or on daylight saving.
 */
export type IsoDate = string;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Returns the UTC-midnight timestamp for a real calendar date, or null if it is not one. */
function toUtcMs(value: string): number | null {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return null;

  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  const ms = Date.UTC(year, month - 1, day);
  const parsed = new Date(ms);

  // Date.UTC silently rolls invalid dates over (Feb 30 → Mar 2), so confirm nothing moved.
  const isSameDate =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;
  return isSameDate ? ms : null;
}

function toUtcMsOrThrow(value: IsoDate): number {
  const ms = toUtcMs(value);
  if (ms === null) throw new RangeError(`Invalid ISO date: "${value}"`);
  return ms;
}

export function isValidIsoDate(value: string): boolean {
  return toUtcMs(value) !== null;
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcMsOrThrow(to) - toUtcMsOrThrow(from)) / MS_PER_DAY);
}

export function isBefore(a: IsoDate, b: IsoDate): boolean {
  return daysBetween(b, a) < 0;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtcMsOrThrow(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}
