import type { IsoDate } from '@sudu/shared';

/**
 * The only way code asks for the current time. Services receive a Clock through their
 * constructor (dependency inversion), so tests can pin "now" and date rules such as
 * "due date cannot be in the past" or the priority score are deterministic.
 */
export interface Clock {
  now(): Date;
  /** Today's calendar date in UTC, e.g. "2026-12-18". */
  today(): IsoDate;
}

const toUtcDate = (date: Date): IsoDate => date.toISOString().slice(0, 10);

export const systemClock: Clock = {
  now: () => new Date(),
  today: () => toUtcDate(new Date()),
};

export function createFixedClock(isoDateTime: string): Clock {
  const fixedMs = Date.parse(isoDateTime);
  if (Number.isNaN(fixedMs)) throw new RangeError(`Invalid timestamp: "${isoDateTime}"`);

  return {
    now: () => new Date(fixedMs),
    today: () => toUtcDate(new Date(fixedMs)),
  };
}
