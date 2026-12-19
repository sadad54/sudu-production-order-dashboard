import type Database from 'better-sqlite3';

/** One schema change. Once released, a migration is never edited: changes go in a new one. */
export interface Migration {
  id: string;
  sql: string;
}

/**
 * Applies migrations that have not run yet, in order, inside a single transaction: either all
 * pending migrations succeed or the database is left exactly as it was.
 * Returns the ids that were applied.
 */
export function runMigrations(db: Database.Database, migrations: readonly Migration[]): string[] {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id         TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`);

  const applied = new Set(db.prepare('SELECT id FROM schema_migrations').pluck().all() as string[]);
  const pending = migrations.filter((migration) => !applied.has(migration.id));
  const record = db.prepare('INSERT INTO schema_migrations (id) VALUES (?)');

  db.transaction(() => {
    for (const migration of pending) {
      db.exec(migration.sql);
      record.run(migration.id);
    }
  })();

  return pending.map((migration) => migration.id);
}
