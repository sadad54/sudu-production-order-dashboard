import type Database from 'better-sqlite3';
import { listOrdersQuerySchema, type ListOrdersQuery, type OrderStatus } from '@sudu/shared';
import type { OrderListParams } from '../../../src/modules/orders/order.repository';
import { SqliteOrderRepository } from '../../../src/modules/orders/sqlite-order.repository';
import { createTestDatabase } from '../../helpers/test-db';

const TODAY = '2026-12-18';

/** Six orders whose priorities were worked out by hand (today = 2026-12-18). */
const FIXTURES: Array<{ name: string; qty: number; due: string; status: OrderStatus }> = [
  { name: 'Hydraulic Pump', qty: 750, due: '2026-12-19', status: 'Pending' }, // 1: score 86
  { name: 'Steel Flange DN50', qty: 5, due: '2026-12-15', status: 'In Progress' }, // 2: 73, overdue
  { name: 'Servo Motor Housing', qty: 100, due: '2026-12-28', status: 'Pending' }, // 3: 50
  { name: 'Conveyor Belt', qty: 2000, due: '2027-02-16', status: 'Pending' }, // 4: 37
  { name: 'pump seal kit', qty: 1000, due: '2027-01-01', status: 'Completed' }, // 5: null
  { name: 'Gearbox Assembly', qty: 9, due: '2026-12-10', status: 'Completed' }, // 6: null, late but done
];

let db: Database.Database;
let repo: SqliteOrderRepository;

/** Builds list params the same way the API will: through the shared query schema. */
const params = (query: Record<string, unknown> = {}): OrderListParams => ({
  ...(listOrdersQuerySchema.parse(query) as ListOrdersQuery),
  today: TODAY,
});

const ids = async (query: Record<string, unknown> = {}) =>
  (await repo.list(params({ pageSize: '100', ...query }))).records.map((r) => r.id);

async function insertFixtures() {
  for (const [index, f] of FIXTURES.entries()) {
    await repo.create({
      productName: f.name,
      quantity: f.qty,
      dueDate: f.due,
      status: f.status,
      now: `2026-12-18T09:0${index}:00.000Z`,
    });
  }
}

beforeEach(async () => {
  db = createTestDatabase();
  repo = new SqliteOrderRepository(db);
  await insertFixtures();
});

afterEach(() => db.close());

describe('SqliteOrderRepository.list', () => {
  it('paginates in the database and reports the total', async () => {
    const page = await repo.list(params({ page: '2', pageSize: '2' }));
    expect(page.total).toBe(6);
    expect(page.records.map((r) => r.id)).toEqual([3, 4]);
  });

  it('returns an empty page past the end without failing', async () => {
    const page = await repo.list(params({ page: '9', pageSize: '10' }));
    expect(page).toEqual({ records: [], total: 6 });
  });

  it('filters by status', async () => {
    expect(await ids({ status: 'Pending' })).toEqual([1, 3, 4]);
  });

  it('searches product names case-insensitively', async () => {
    expect(await ids({ search: 'PUMP', sortBy: 'createdAt', sortDir: 'asc' })).toEqual([1, 5]);
  });

  it.each(['PO-00003', 'po3', '3'])('finds an order by its number %p', async (search) => {
    expect(await ids({ search })).toEqual([3]);
  });

  it('search treats % _ and quotes literally', async () => {
    for (const name of ['50% Alloy', '5000 Alloy', 'a_b', 'axb', "O'Brien Gear"]) {
      await repo.create({
        productName: name,
        quantity: 1,
        dueDate: '2027-01-01',
        status: 'Pending',
        now: '2026-12-18T10:00:00.000Z',
      });
    }
    const names = async (search: string) =>
      (await repo.list(params({ search }))).records.map((r) => r.productName);

    expect(await names('50%')).toEqual(['50% Alloy']);
    expect(await names('a_b')).toEqual(['a_b']);
    expect(await names("O'Brien")).toEqual(["O'Brien Gear"]);
  });

  it.each([
    ['priority', 'desc', [1, 2, 3, 4, 6, 5]],
    ['priority', 'asc', [4, 3, 2, 1, 5, 6]],
    ['dueDate', 'asc', [6, 2, 1, 3, 5, 4]],
    ['dueDate', 'desc', [4, 5, 3, 1, 2, 6]],
    ['quantity', 'asc', [2, 6, 3, 1, 5, 4]],
    ['quantity', 'desc', [4, 5, 1, 3, 6, 2]],
    ['productName', 'asc', [4, 6, 1, 5, 3, 2]],
    ['productName', 'desc', [2, 3, 5, 1, 6, 4]],
    ['createdAt', 'asc', [1, 2, 3, 4, 5, 6]],
    ['createdAt', 'desc', [6, 5, 4, 3, 2, 1]],
  ])('sorts by %s %s (completed orders last for priority)', async (sortBy, sortDir, expected) => {
    expect(await ids({ sortBy, sortDir })).toEqual(expected);
  });

  it('breaks ties by id so pages stay stable', async () => {
    await repo.create({
      productName: 'Twin of Hydraulic Pump',
      quantity: 750,
      dueDate: '2026-12-19',
      status: 'Pending',
      now: '2026-12-18T11:00:00.000Z',
    });
    expect((await ids({ sortBy: 'dueDate', sortDir: 'asc' })).slice(2, 4)).toEqual([1, 7]);
  });

  it('works on an empty table', async () => {
    db.exec('DELETE FROM orders');
    expect(await repo.list(params())).toEqual({ records: [], total: 0 });
  });
});

describe('SqliteOrderRepository.summarize', () => {
  it('counts every status and the overdue open orders, ignoring filters', async () => {
    expect(await repo.summarize(TODAY)).toEqual({
      countsByStatus: { Pending: 3, 'In Progress': 1, Completed: 2 },
      overdueCount: 1,
    });
  });

  it('returns zeros for an empty table', async () => {
    db.exec('DELETE FROM orders');
    expect(await repo.summarize(TODAY)).toEqual({
      countsByStatus: { Pending: 0, 'In Progress': 0, Completed: 0 },
      overdueCount: 0,
    });
  });
});

describe('SqliteOrderRepository.create / findById', () => {
  it('stores the order and returns the full record', async () => {
    const created = await repo.create({
      productName: 'Valve Body',
      quantity: 40,
      dueDate: '2027-03-01',
      status: 'Pending',
      now: '2026-12-18T12:00:00.000Z',
    });
    expect(created).toEqual({
      id: 7,
      productName: 'Valve Body',
      quantity: 40,
      status: 'Pending',
      dueDate: '2027-03-01',
      createdAt: '2026-12-18T12:00:00.000Z',
      updatedAt: '2026-12-18T12:00:00.000Z',
    });
    expect(await repo.findById(7)).toEqual(created);
  });

  it('returns null for an unknown id', async () => {
    expect(await repo.findById(999)).toBeNull();
  });
});

describe('SqliteOrderRepository.updateStatusIfCurrent', () => {
  const now = '2026-12-18T13:00:00.000Z';

  it('updates status and updatedAt when the current status matches', async () => {
    const updated = await repo.updateStatusIfCurrent(1, 'Pending', 'In Progress', now);
    expect(updated).toMatchObject({ id: 1, status: 'In Progress', updatedAt: now });
    expect(updated?.createdAt).toBe('2026-12-18T09:00:00.000Z');
  });

  it('updateStatusIfCurrent returns null when status changed', async () => {
    expect(await repo.updateStatusIfCurrent(2, 'Pending', 'In Progress', now)).toBeNull();
    expect((await repo.findById(2))?.status).toBe('In Progress');
  });

  it('returns null for an unknown id', async () => {
    expect(await repo.updateStatusIfCurrent(999, 'Pending', 'In Progress', now)).toBeNull();
  });
});
