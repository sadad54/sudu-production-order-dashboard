import { loadConfig } from '../shared/config';
import { openDatabase } from '../shared/db/connection';
import { runMigrations } from '../shared/db/migrator';
import { MIGRATIONS } from '../shared/db/migrations';

/** `npm run db:migrate`: brings the configured database up to the latest schema. */
const config = loadConfig(process.env);
const db = openDatabase(config.databasePath);
const applied = runMigrations(db, MIGRATIONS);
db.close();

console.info(
  applied.length > 0 ? `Applied migrations: ${applied.join(', ')}` : 'Database already up to date',
);
