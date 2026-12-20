import { createBcryptHasher } from '../modules/auth/password-hasher';
import { systemClock } from '../shared/clock';
import { loadConfig } from '../shared/config';
import { openDatabase } from '../shared/db/connection';
import { runMigrations } from '../shared/db/migrator';
import { MIGRATIONS } from '../shared/db/migrations';
import { seedDatabase, seedUsersFromEnv } from '../shared/db/seed';

/**
 * `npm run db:seed`: migrates, then replaces all orders with the demo set (users are upserted).
 * `--if-empty` keeps existing orders; the production container runs it on every start.
 */
async function main(): Promise<void> {
  const onlyIfEmpty = process.argv.includes('--if-empty');
  const config = loadConfig(process.env);
  const users = seedUsersFromEnv(process.env);
  const db = openDatabase(config.databasePath);
  try {
    runMigrations(db, MIGRATIONS);
    const result = await seedDatabase(db, {
      clock: systemClock,
      hasher: createBcryptHasher(),
      users,
      onlyIfEmpty,
    });
    console.info(
      `Seeded ${result.orders} orders and ${result.users} users into ${config.databasePath}`,
    );
  } finally {
    db.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
