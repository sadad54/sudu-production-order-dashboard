/**
 * Priority score: a transparent, rule-based heuristic (not a trained model).
 *
 *   score = round((70 × urgency + 30 × size) / 100)        0–100, higher = more urgent
 *
 * Urgency comes from days until the due date and size from the quantity, each looked up in a
 * band table below. The tables are the single source of truth: the API also turns them into a
 * SQL expression so the database can sort by priority, and a parity test keeps the two in step.
 * A trained model could later replace `explainPriority` without changing the API contract.
 */
import type { Priority, PriorityLevel } from '../api/api-types';
import { daysBetween, type IsoDate } from '../dates/iso-date';
import type { OrderStatus } from '../orders/order-status';

export interface UrgencyBand {
  /** The band applies when days until due is at most this value. */
  maxDaysUntilDue: number;
  points: number;
}

export interface SizeBand {
  /** The band applies when quantity is at least this value. */
  minQuantity: number;
  points: number;
}

/** Checked top to bottom; the first matching band wins. The last band catches everything else. */
export const URGENCY_BANDS: readonly UrgencyBand[] = [
  { maxDaysUntilDue: -1, points: 100 }, // overdue
  { maxDaysUntilDue: 2, points: 90 },
  { maxDaysUntilDue: 7, points: 70 },
  { maxDaysUntilDue: 14, points: 50 },
  { maxDaysUntilDue: 30, points: 30 },
  { maxDaysUntilDue: Infinity, points: 10 },
];

/** Checked top to bottom; the first matching band wins. The last band catches everything else. */
export const SIZE_BANDS: readonly SizeBand[] = [
  { minQuantity: 1000, points: 100 },
  { minQuantity: 500, points: 75 },
  { minQuantity: 100, points: 50 },
  { minQuantity: 10, points: 25 },
  { minQuantity: 0, points: 10 },
];

/**
 * Whole-number percentages rather than 0.7 / 0.3. Floating-point weights turn some exact halves
 * into values just below .5 (70% of 1 + 30% of 36 = 11.5 becomes 11.499999999999998), so
 * rounding would go the wrong way. No pair in today's band tables hits this, but 172 of the
 * 10,201 possible point pairs do, so the formula stays correct if the bands are ever retuned.
 */
export const PRIORITY_WEIGHT_PERCENT = { urgency: 70, size: 30 } as const;

export const PRIORITY_LEVEL_THRESHOLDS = { high: 70, medium: 40 } as const;

export type PriorityInput = { status: OrderStatus; dueDate: IsoDate; quantity: number };

export interface PriorityBreakdown extends Priority {
  daysUntilDue: number;
  urgencyPoints: number;
  sizePoints: number;
}

function lastBand<T>(bands: readonly T[]): T {
  const band = bands.at(-1);
  if (band === undefined) throw new Error('Priority band table must not be empty');
  return band;
}

export function urgencyPoints(daysUntilDue: number): number {
  const band =
    URGENCY_BANDS.find((b) => daysUntilDue <= b.maxDaysUntilDue) ?? lastBand(URGENCY_BANDS);
  return band.points;
}

export function sizePoints(quantity: number): number {
  const band = SIZE_BANDS.find((b) => quantity >= b.minQuantity) ?? lastBand(SIZE_BANDS);
  return band.points;
}

/** Combines urgency and size points into a 0–100 score; exact halves round up. */
export function weightedScore(urgency: number, size: number): number {
  return Math.round(
    (PRIORITY_WEIGHT_PERCENT.urgency * urgency + PRIORITY_WEIGHT_PERCENT.size * size) / 100,
  );
}

export function priorityLevel(score: number): PriorityLevel {
  if (score >= PRIORITY_LEVEL_THRESHOLDS.high) return 'High';
  if (score >= PRIORITY_LEVEL_THRESHOLDS.medium) return 'Medium';
  return 'Low';
}

/** Full breakdown for the "Why this priority?" view; null for completed orders. */
export function explainPriority(input: PriorityInput, today: IsoDate): PriorityBreakdown | null {
  if (input.status === 'Completed') return null;

  const daysUntilDue = daysBetween(today, input.dueDate);
  const urgency = urgencyPoints(daysUntilDue);
  const size = sizePoints(input.quantity);
  const score = weightedScore(urgency, size);

  return {
    daysUntilDue,
    urgencyPoints: urgency,
    sizePoints: size,
    score,
    level: priorityLevel(score),
  };
}

export function calculatePriority(input: PriorityInput, today: IsoDate): Priority | null {
  const breakdown = explainPriority(input, today);
  return breakdown && { score: breakdown.score, level: breakdown.level };
}
