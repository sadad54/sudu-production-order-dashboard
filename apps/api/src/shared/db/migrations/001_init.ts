import type { Migration } from '../migrator';

/*
 * The CHECK constraints repeat a few values from @sudu/shared on purpose. They are a second line
 * of defence behind request validation, and a migration is a frozen record of the schema: it
 * must not change when application code changes later.
 *
 * due_date uses `IS` rather than `=`: date('not-a-date') is NULL, and `NULL = x` is NULL, which
 * a CHECK constraint treats as passing. `IS` compares NULL as an ordinary value, so it fails.
 */
export const m001Init: Migration = {
  id: '001_init',
  sql: `
    CREATE TABLE orders (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      product_name TEXT    NOT NULL CHECK (length(trim(product_name)) BETWEEN 1 AND 120),
      quantity     INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 1000000),
      status       TEXT    NOT NULL DEFAULT 'Pending'
                           CHECK (status IN ('Pending', 'In Progress', 'Completed')),
      due_date     TEXT    NOT NULL CHECK (date(due_date) IS due_date),
      created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    -- Status filter + overdue count; due-date sorting; newest-first sorting.
    CREATE INDEX idx_orders_status_due ON orders (status, due_date);
    CREATE INDEX idx_orders_due        ON orders (due_date);
    CREATE INDEX idx_orders_created    ON orders (created_at);
  `,
};
