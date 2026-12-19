import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../../../src/shared/db/connection';
import { runMigrations, type Migration } from '../../../src/shared/db/migrator';
import { MIGRATIONS } from '../../../src/shared/db/migrations';
import { createTestDatabase } from '../../helpers/test-db';

describe('runMigrations', () => {
  it('applies pending migrations once and is idempotent', () => {
    const db = openDatabase(':memory:');
    expect(runMigrations(db, MIGRATIONS)).toEqual(['001_init', '002_users']);
    expect(runMigrations(db, MIGRATIONS)).toEqual([]);
    expect(db.prepare('SELECT id FROM schema_migrations').pluck().all()).toEqual([
      '001_init',
      '002_users',
    ]);
    db.close();
  });

  it('rolls back everything if a migration fails', () => {
    const db = openDatabase(':memory:');
    const broken: Migration[] = [
      { id: '001_ok', sql: 'CREATE TABLE a (x INTEGER);' },
      { id: '002_broken', sql: 'CREATE TABLE b (x INTEGER); THIS IS NOT SQL;' },
    ];
    expect(() => runMigrations(db, broken)).toThrow();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('a', 'b')")
      .pluck()
      .all();
    expect(tables).toEqual([]);
    db.close();
  });
});

describe('orders table constraints', () => {
  const db = createTestDatabase();
  const insert = db.prepare(
    'INSERT INTO orders (product_name, quantity, status, due_date) VALUES (?, ?, ?, ?)',
  );

  afterAll(() => db.close());

  it('accepts a valid row and fills defaults', () => {
    const { lastInsertRowid } = insert.run('Pump', 5, 'Pending', '2027-01-15');
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(lastInsertRowid) as Record<
      string,
      unknown
    >;
    expect(row.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(row.updated_at).toBe(row.created_at);
  });

  it.each([
    ['a zero quantity', ['Pump', 0, 'Pending', '2027-01-15']],
    ['a quantity above the cap', ['Pump', 1_000_001, 'Pending', '2027-01-15']],
    ['an unknown status', ['Pump', 5, 'Done', '2027-01-15']],
    ['an impossible date', ['Pump', 5, 'Pending', '2027-02-30']],
    ['text that is not a date', ['Pump', 5, 'Pending', 'not-a-date']],
    ['a date with a time part', ['Pump', 5, 'Pending', '2027-01-15 10:00']],
    ['a whitespace-only product name', ['   ', 5, 'Pending', '2027-01-15']],
    ['a 121-character product name', ['x'.repeat(121), 5, 'Pending', '2027-01-15']],
  ])('rejects %s', (_label, values) => {
    expect(() => insert.run(...values)).toThrow(
      expect.objectContaining({ code: 'SQLITE_CONSTRAINT_CHECK' }),
    );
  });
});

describe('openDatabase', () => {
  it('creates the parent folder and enables WAL for file databases', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sudu-db-'));
    const path = join(dir, 'nested', 'orders.db');
    const db = openDatabase(path);

    expect(existsSync(path)).toBe(true);
    expect(db.pragma('journal_mode', { simple: true })).toBe('wal');
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1);

    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
});
