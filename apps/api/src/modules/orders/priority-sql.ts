import { PRIORITY_WEIGHT_PERCENT, SIZE_BANDS, URGENCY_BANDS, type OrderStatus } from '@sudu/shared';

/** SQL expressions for the three inputs, e.g. column names or bound parameters. */
export interface PrioritySqlInputs {
  daysUntilDue: string;
  quantity: string;
  status: string;
}

const COMPLETED: OrderStatus = 'Completed';

/** Turns a band table into a SQL CASE; the last band is the catch-all ELSE. */
function bandCase<B extends { points: number }>(
  bands: readonly B[],
  condition: (band: B) => string,
): string {
  const whens = bands.slice(0, -1).map((band) => `WHEN ${condition(band)} THEN ${band.points}`);
  return `CASE ${whens.join(' ')} ELSE ${bands.at(-1)?.points ?? 0} END`;
}

/**
 * Builds the priority score as a SQL expression from the same band tables and weights the
 * TypeScript `calculatePriority` uses, so the database can sort by priority across pages.
 * Only constants from @sudu/shared and the caller's fixed expressions are interpolated; user
 * input is always passed separately as bound parameters.
 */
export function buildPriorityScoreSql({
  daysUntilDue,
  quantity,
  status,
}: PrioritySqlInputs): string {
  const urgency = bandCase(URGENCY_BANDS, (b) => `${daysUntilDue} <= ${b.maxDaysUntilDue}`);
  const size = bandCase(SIZE_BANDS, (b) => `${quantity} >= ${b.minQuantity}`);
  const { urgency: urgencyWeight, size: sizeWeight } = PRIORITY_WEIGHT_PERCENT;

  return `CASE WHEN ${status} = '${COMPLETED}' THEN NULL
    ELSE CAST(ROUND((${urgencyWeight} * (${urgency}) + ${sizeWeight} * (${size})) / 100.0) AS INTEGER)
  END`;
}
