import { createOrderBodySchema, ORDER_STATUSES } from '@sudu/shared';
import { createBcryptHasher } from '../../../src/modules/auth/password-hasher';
import { SqliteUserRepository } from '../../../src/modules/auth/sqlite-user.repository';
import { SqliteOrderRepository } from '../../../src/modules/orders/sqlite-order.repository';
import { createFixedClock } from '../../../src/shared/clock';
import { SEED_ORDERS } from '../../../src/shared/db/seed-data';
import { seedDatabase, seedUsersFromEnv, type SeedUser } from '../../../src/shared/db/seed';
import { createTestDatabase } from '../../helpers/test-db';

const TODAY = '2026-12-18';
const clock = createFixedClock(`${TODAY}T09:00:00.000Z`);
const hasher = createBcryptHasher(4);
const USERS: SeedUser[] = [
  { username: 'manager', password: 'Manager#2026', role: 'manager' },
  { username: 'viewer', password: 'Viewer#2026', role: 'viewer' },
];

const count = (db: ReturnType<typeof createTestDatabase>, table: string) =>
  db.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get();

describe('SEED_ORDERS', () => {
  it('holds 40 realistic orders covering every status', () => {
    expect(SEED_ORDERS).toHaveLength(40);
    for (const status of ORDER_STATUSES) {
      expect(SEED_ORDERS.some((order) => order.status === status)).toBe(true);
    }
  });

  it('includes overdue open orders, so the overdue card has something to show', () => {
    const overdue = SEED_ORDERS.filter((o) => o.dueInDays < 0 && o.status !== 'Completed');
    expect(overdue.length).toBeGreaterThanOrEqual(5);
  });

  it('passes the same validation as a real create request (past due dates aside)', () => {
    for (const order of SEED_ORDERS) {
      const body = { productName: order.productName, quantity: order.quantity, dueDate: TODAY };
      expect(createOrderBodySchema.safeParse(body).success).toBe(true);
    }
  });
});

describe('seedDatabase', () => {
  it('loads the orders with due dates relative to today, and the users', async () => {
    const db = createTestDatabase();

    expect(await seedDatabase(db, { clock, hasher, users: USERS })).toEqual({
      orders: 40,
      users: 2,
    });

    const summary = await new SqliteOrderRepository(db).summarize(TODAY);
    expect(summary.overdueCount).toBeGreaterThanOrEqual(1);
    const first = await new SqliteOrderRepository(db).findById(1);
    expect(first?.dueDate).toBe('2026-12-19'); // first seed row is due in 1 day
  });

  it('is repeatable: seeding twice leaves 40 orders, 2 users and ids starting at 1', async () => {
    const db = createTestDatabase();
    await seedDatabase(db, { clock, hasher, users: USERS });
    await seedDatabase(db, { clock, hasher, users: USERS });

    expect(count(db, 'orders')).toBe(40);
    expect(count(db, 'users')).toBe(2);
    expect(db.prepare('SELECT MIN(id) FROM orders').pluck().get()).toBe(1);
  });

  it('stores users with a hash that verifies, never the plain password', async () => {
    const db = createTestDatabase();
    await seedDatabase(db, { clock, hasher, users: USERS });

    const manager = await new SqliteUserRepository(db).findByUsername('manager');
    expect(manager?.passwordHash).not.toBe('Manager#2026');
    expect(await hasher.verify('Manager#2026', manager?.passwordHash ?? '')).toBe(true);
  });

  describe('with onlyIfEmpty (used on every production boot)', () => {
    it('loads the demo orders into an empty database', async () => {
      const db = createTestDatabase();

      expect(await seedDatabase(db, { clock, hasher, users: USERS, onlyIfEmpty: true })).toEqual({
        orders: 40,
        users: 2,
      });
      expect(count(db, 'orders')).toBe(40);
    });

    it('keeps existing orders untouched, so a restart never wipes real data', async () => {
      const db = createTestDatabase();
      await seedDatabase(db, { clock, hasher, users: USERS });
      await new SqliteOrderRepository(db).create({
        productName: 'Created after deploy',
        quantity: 5,
        status: 'Pending',
        dueDate: TODAY,
        now: clock.now().toISOString(),
      });

      expect(await seedDatabase(db, { clock, hasher, users: USERS, onlyIfEmpty: true })).toEqual({
        orders: 0,
        users: 2,
      });
      expect(count(db, 'orders')).toBe(41);
    });

    it('still updates the demo users, so a rotated password takes effect on restart', async () => {
      const db = createTestDatabase();
      await seedDatabase(db, { clock, hasher, users: USERS });
      const rotated: SeedUser[] = [{ ...USERS[0]!, password: 'Rotated#2027' }, USERS[1]!];

      await seedDatabase(db, { clock, hasher, users: rotated, onlyIfEmpty: true });

      const manager = await new SqliteUserRepository(db).findByUsername('manager');
      expect(await hasher.verify('Rotated#2027', manager?.passwordHash ?? '')).toBe(true);
    });
  });

  it('changes nothing if any part fails', async () => {
    const db = createTestDatabase();
    await seedDatabase(db, { clock, hasher, users: USERS });
    const brokenUsers = [{ username: 'x', password: 'x', role: 'admin' }] as unknown as SeedUser[];

    await expect(seedDatabase(db, { clock, hasher, users: brokenUsers })).rejects.toThrow();

    expect(count(db, 'orders')).toBe(40);
    expect(count(db, 'users')).toBe(2);
  });
});

describe('seedUsersFromEnv', () => {
  const env = {
    SEED_MANAGER_USERNAME: 'manager',
    SEED_MANAGER_PASSWORD: 'Manager#2026',
    SEED_VIEWER_USERNAME: 'viewer',
    SEED_VIEWER_PASSWORD: 'Viewer#2026',
  };

  it('reads one manager and one viewer', () => {
    expect(seedUsersFromEnv(env)).toEqual(USERS);
  });

  it('rejects a password under 8 characters, e.g. one cut short by an unquoted # in .env', () => {
    expect(() => seedUsersFromEnv({ ...env, SEED_MANAGER_PASSWORD: 'Manager' })).toThrow(
      /SEED_MANAGER_PASSWORD/,
    );
  });

  it('names the missing variables instead of seeding without them', () => {
    expect(() => seedUsersFromEnv({ ...env, SEED_VIEWER_PASSWORD: '' })).toThrow(
      /SEED_VIEWER_PASSWORD/,
    );
  });
});
