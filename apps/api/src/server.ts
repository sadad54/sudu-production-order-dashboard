import { createApp } from './app';
import { buildContainer } from './container';
import { systemClock } from './shared/clock';
import { loadConfig } from './shared/config';
import { openDatabase } from './shared/db/connection';
import { runMigrations } from './shared/db/migrator';
import { MIGRATIONS } from './shared/db/migrations';

/** Process entry point: the only file that reads process.env, opens files and listens on a port. */
const config = loadConfig(process.env);
const db = openDatabase(config.databasePath);
runMigrations(db, MIGRATIONS);

const app = createApp(buildContainer(config, db, systemClock));
const server = app.listen(config.port, () => {
  console.info(`API listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

/** Stop accepting requests, let in-flight ones finish, then close the database cleanly. */
function shutdown(signal: NodeJS.Signals): void {
  console.info(`${signal} received, shutting down`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
