import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';

const IN_MEMORY = ':memory:';

/**
 * Opens (and creates if needed) the SQLite database.
 * WAL mode lets readers keep reading while a write is in progress, which matters once several
 * users load the dashboard at the same time.
 */
export function openDatabase(path: string): Database.Database {
  if (path !== IN_MEMORY) mkdirSync(dirname(path), { recursive: true });

  const db = new Database(path);
  if (path !== IN_MEMORY) db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}
