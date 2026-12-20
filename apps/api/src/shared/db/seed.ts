import type Database from 'better-sqlite3';
import { z } from 'zod';
import { addDays, type Role } from '@sudu/shared';
import type { PasswordHasher } from '../../modules/auth/password-hasher';
import { SqliteUserRepository } from '../../modules/auth/sqlite-user.repository';
import { SqliteOrderRepository } from '../../modules/orders/sqlite-order.repository';
import type { Clock } from '../clock';
import { SEED_ORDERS } from './seed-data';

export interface SeedUser {
  username: string;
  password: string;
  role: Role;
}

export interface SeedDependencies {
  clock: Clock;
  hasher: PasswordHasher;
  users: readonly SeedUser[];
  /** Leave orders alone when any exist (safe on every boot); users are still upserted. */
  onlyIfEmpty?: boolean;
}

const MINUTE_MS = 60_000;

/**
 * Replaces all orders with the demo set and creates (or resets) the demo users. Running it twice
 * gives the same result, and if anything fails the database is left exactly as it was.
 * With `onlyIfEmpty`, existing orders are kept and only an empty table gets the demo set.
 * Inserts go through the real repositories, so seeded rows are stored exactly like real ones.
 */
export async function seedDatabase(
  db: Database.Database,
  { clock, hasher, users, onlyIfEmpty = false }: SeedDependencies,
): Promise<{ orders: number; users: number }> {
  // bcrypt is deliberately slow, so hash before the transaction starts and keep the lock short.
  const hashedUsers = await Promise.all(
    users.map(async ({ username, password, role }) => ({
      username,
      role,
      passwordHash: await hasher.hash(password),
    })),
  );
  const orderRepo = new SqliteOrderRepository(db);
  const userRepo = new SqliteUserRepository(db);
  const today = clock.today();
  const now = clock.now().getTime();

  /*
   * An explicit transaction rather than db.transaction(): the repositories are async. This is
   * safe because better-sqlite3 runs each statement synchronously on this one connection, and
   * the seed script is its only user.
   */
  let ordersInserted = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    const hasOrders = db.prepare('SELECT 1 FROM orders LIMIT 1').get() !== undefined;
    if (!(onlyIfEmpty && hasOrders)) {
      db.exec(`DELETE FROM orders; DELETE FROM sqlite_sequence WHERE name = 'orders';`);
      for (const [index, order] of SEED_ORDERS.entries()) {
        await orderRepo.create({
          productName: order.productName,
          quantity: order.quantity,
          status: order.status,
          dueDate: addDays(today, order.dueInDays),
          // One minute apart, oldest first, so "newest first" sorting has a meaningful order.
          now: new Date(now - (SEED_ORDERS.length - index) * MINUTE_MS).toISOString(),
        });
      }
      ordersInserted = SEED_ORDERS.length;
    }
    for (const user of hashedUsers) await userRepo.upsert(user);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return { orders: ordersInserted, users: hashedUsers.length };
}

/*
 * A minimum length also catches a classic .env mistake: an unquoted '#' starts a comment, so
 * PASSWORD=Manager#2026 is read as 'Manager'. Failing loudly beats seeding the wrong password.
 */
const MIN_SEED_PASSWORD_LENGTH = 8;
const seedPassword = z.string().min(MIN_SEED_PASSWORD_LENGTH);

const seedEnvSchema = z.object({
  SEED_MANAGER_USERNAME: z.string().min(1),
  SEED_MANAGER_PASSWORD: seedPassword,
  SEED_VIEWER_USERNAME: z.string().min(1),
  SEED_VIEWER_PASSWORD: seedPassword,
});

/** The demo accounts come from the environment, so no credentials are hard-coded in the repo. */
export function seedUsersFromEnv(env: NodeJS.ProcessEnv): SeedUser[] {
  const result = seedEnvSchema.safeParse(env);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join('.'));
    throw new Error(
      `Set these variables before seeding (passwords need 8+ characters; see .env.example): ${missing.join(', ')}`,
    );
  }
  const vars = result.data;
  return [
    { username: vars.SEED_MANAGER_USERNAME, password: vars.SEED_MANAGER_PASSWORD, role: 'manager' },
    { username: vars.SEED_VIEWER_USERNAME, password: vars.SEED_VIEWER_PASSWORD, role: 'viewer' },
  ];
}
