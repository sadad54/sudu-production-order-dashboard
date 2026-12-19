import type { Role } from '@sudu/shared';

/** A user as stored. The password hash never leaves the auth module. */
export interface UserRecord {
  id: number;
  username: string;
  passwordHash: string;
  role: Role;
}

export type NewUserRecord = Omit<UserRecord, 'id'>;

/** Persistence boundary for users: deliberately separate from (and smaller than) orders. */
export interface UserRepository {
  findByUsername(username: string): Promise<UserRecord | null>;
  findById(id: number): Promise<UserRecord | null>;
  /** Creates the user, or updates the hash and role of an existing one with that username. */
  upsert(user: NewUserRecord): Promise<UserRecord>;
}
