import { SqliteUserRepository } from '../../../src/modules/auth/sqlite-user.repository';
import { createTestDatabase } from '../../helpers/test-db';

describe('SqliteUserRepository', () => {
  it('finds users by username and by id', async () => {
    const repo = new SqliteUserRepository(createTestDatabase());
    const created = await repo.upsert({ username: 'viewer', passwordHash: 'h1', role: 'viewer' });

    expect(await repo.findByUsername('viewer')).toEqual(created);
    expect(await repo.findById(created.id)).toEqual(created);
    expect(await repo.findByUsername('missing')).toBeNull();
    expect(await repo.findById(999)).toBeNull();
  });

  it('upserts by username: a second call updates the hash and role instead of duplicating', async () => {
    const repo = new SqliteUserRepository(createTestDatabase());
    const first = await repo.upsert({ username: 'sam', passwordHash: 'h1', role: 'viewer' });
    const second = await repo.upsert({ username: 'sam', passwordHash: 'h2', role: 'manager' });

    expect(second).toEqual({ id: first.id, username: 'sam', passwordHash: 'h2', role: 'manager' });
  });
});
