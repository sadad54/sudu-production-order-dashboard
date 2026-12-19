import type Database from 'better-sqlite3';
import type { Express } from 'express';
import type { IsoDate, Role } from '@sudu/shared';
import { createApp } from '../../src/app';
import { buildContainer } from '../../src/container';
import { createBcryptHasher } from '../../src/modules/auth/password-hasher';
import { SqliteUserRepository } from '../../src/modules/auth/sqlite-user.repository';
import { createFixedClock } from '../../src/shared/clock';
import { loadConfig } from '../../src/shared/config';
import { createTestDatabase } from './test-db';

/** The cheapest cost bcrypt allows: hashing stays real but tests stay fast. */
const FAST_BCRYPT_ROUNDS = 4;
const DEFAULT_TODAY: IsoDate = '2026-12-18';

export const TEST_USERS: Record<Role, { username: string; password: string }> = {
  manager: { username: 'manager', password: 'Manager#Test1' },
  viewer: { username: 'viewer', password: 'Viewer#Test1' },
};

export interface TestApp {
  app: Express;
  db: Database.Database;
  managerToken: string;
  viewerToken: string;
}

/**
 * The real app, wired by the real composition root, on a fresh in-memory database with a fixed
 * clock (so dates and priorities are deterministic) and one signed-in manager and viewer.
 */
export async function createTestApp(options: { today?: IsoDate } = {}): Promise<TestApp> {
  const config = loadConfig({ NODE_ENV: 'test' });
  const db = createTestDatabase();
  const hasher = createBcryptHasher(FAST_BCRYPT_ROUNDS);
  const clock = createFixedClock(`${options.today ?? DEFAULT_TODAY}T09:00:00.000Z`);
  const deps = buildContainer(config, db, clock, hasher);

  const users = new SqliteUserRepository(db);
  const tokens = {} as Record<Role, string>;
  for (const role of Object.keys(TEST_USERS) as Role[]) {
    const { username, password } = TEST_USERS[role];
    const user = await users.upsert({ username, passwordHash: await hasher.hash(password), role });
    tokens[role] = deps.tokenService.sign({ id: user.id, username, role }).token;
  }

  return { app: createApp(deps), db, managerToken: tokens.manager, viewerToken: tokens.viewer };
}
