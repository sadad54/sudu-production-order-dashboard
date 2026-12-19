import { addDays, calculatePriority, ORDER_STATUSES } from '@sudu/shared';
import { buildPriorityScoreSql } from '../../../src/modules/orders/priority-sql';
import { createTestDatabase } from '../../helpers/test-db';

/**
 * The priority rules exist once (in @sudu/shared) but are evaluated in two places: TypeScript
 * for the API response, and SQL so the database can sort by priority across pages. This test
 * proves both give the same answer across every band boundary.
 */
describe('priority SQL / TypeScript parity', () => {
  const db = createTestDatabase();
  const TODAY = '2026-12-18';
  const statement = db
    .prepare(
      `SELECT ${buildPriorityScoreSql({
        daysUntilDue: '@days',
        quantity: '@quantity',
        status: '@status',
      })} AS score`,
    )
    .pluck();

  afterAll(() => db.close());

  const DAYS = [-30, -5, -1, 0, 1, 2, 3, 7, 8, 14, 15, 30, 31, 90];
  const QUANTITIES = [1, 9, 10, 99, 100, 499, 500, 999, 1000, 5000, 1_000_000];
  const cases = ORDER_STATUSES.flatMap((status) =>
    DAYS.flatMap((days) => QUANTITIES.map((quantity) => ({ status, days, quantity }))),
  );

  it(`agrees on all ${cases.length} combinations`, () => {
    const mismatches = cases.filter(({ status, days, quantity }) => {
      const expected =
        calculatePriority({ status, quantity, dueDate: addDays(TODAY, days) }, TODAY)?.score ??
        null;
      const actual = statement.get({ days, quantity, status }) as number | null;
      return actual !== expected;
    });
    expect(mismatches).toEqual([]);
  });
});
