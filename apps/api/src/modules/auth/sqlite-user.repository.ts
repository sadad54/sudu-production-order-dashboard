import type Database from 'better-sqlite3';
import type { Role } from '@sudu/shared';
import type { NewUserRecord, UserRecord, UserRepository } from './user.repository';

interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: Role;
}

const COLUMNS = 'id, username, password_hash, role';

const toRecord = (row: UserRow): UserRecord => ({
  id: row.id,
  username: row.username,
  passwordHash: row.password_hash,
  role: row.role,
});

export class SqliteUserRepository implements UserRepository {
  constructor(private readonly db: Database.Database) {}

  async findByUsername(username: string): Promise<UserRecord | null> {
    const row = this.db.prepare(`SELECT ${COLUMNS} FROM users WHERE username = ?`).get(username) as
      UserRow | undefined;
    return row ? toRecord(row) : null;
  }

  async findById(id: number): Promise<UserRecord | null> {
    const row = this.db.prepare(`SELECT ${COLUMNS} FROM users WHERE id = ?`).get(id) as
      UserRow | undefined;
    return row ? toRecord(row) : null;
  }

  async upsert(user: NewUserRecord): Promise<UserRecord> {
    const row = this.db
      .prepare(
        `INSERT INTO users (username, password_hash, role) VALUES (@username, @passwordHash, @role)
         ON CONFLICT (username) DO UPDATE SET password_hash = excluded.password_hash,
                                              role          = excluded.role
         RETURNING ${COLUMNS}`,
      )
      .get(user) as UserRow;
    return toRecord(row);
  }
}
