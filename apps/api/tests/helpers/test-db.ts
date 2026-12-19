import type Database from 'better-sqlite3';
import { openDatabase } from '../../src/shared/db/connection';
import { runMigrations } from '../../src/shared/db/migrator';
import { MIGRATIONS } from '../../src/shared/db/migrations';

/** A fresh, fully migrated in-memory database: isolated per test and never touches dev data. */
export function createTestDatabase(): Database.Database {
  const db = openDatabase(':memory:');
  runMigrations(db, MIGRATIONS);
  return db;
}
