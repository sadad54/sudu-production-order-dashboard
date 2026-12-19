import type { Migration } from '../migrator';

/** Sign-in accounts. Passwords are stored only as bcrypt hashes. Roles mirror ROLES in @sudu/shared. */
export const m002Users: Migration = {
  id: '002_users',
  sql: `
    CREATE TABLE users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL CHECK (role IN ('manager', 'viewer')),
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `,
};
