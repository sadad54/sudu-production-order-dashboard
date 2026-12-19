import type Database from 'better-sqlite3';
import {
  ORDER_STATUSES,
  parseOrderNumber,
  type IsoDate,
  type OrderStatus,
  type SortDirection,
  type SortField,
  type StatusCounts,
} from '@sudu/shared';
import type {
  NewOrderRecord,
  OrderListParams,
  OrderRecord,
  OrderRepository,
  OrderSummary,
} from './order.repository';
import { buildPriorityScoreSql } from './priority-sql';

interface OrderRow {
  id: number;
  product_name: string;
  quantity: number;
  status: OrderStatus;
  due_date: string;
  created_at: string;
  updated_at: string;
}

const COLUMNS = 'id, product_name, quantity, status, due_date, created_at, updated_at';

const PRIORITY_SCORE_SQL = buildPriorityScoreSql({
  daysUntilDue: 'CAST(julianday(due_date) - julianday(@today) AS INTEGER)',
  quantity: 'quantity',
  status: 'status',
});

/** Whitelist: the only SQL that a sort field can ever become. */
const SORT_SQL: Record<SortField, string> = {
  priority: 'priority_score',
  dueDate: 'due_date',
  createdAt: 'created_at',
  quantity: 'quantity',
  productName: 'product_name COLLATE NOCASE',
};
const DIRECTION_SQL: Record<SortDirection, string> = { asc: 'ASC', desc: 'DESC' };

const LIKE_ESCAPE = '\\';
/** Makes %, _ and the escape character match themselves in a LIKE pattern. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, (ch) => LIKE_ESCAPE + ch);

function toRecord(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    productName: row.product_name,
    quantity: row.quantity,
    status: row.status,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** WHERE clause and its bound parameters, built once and shared by the page and count queries. */
function buildFilter(params: OrderListParams): { where: string; values: Record<string, unknown> } {
  const conditions: string[] = [];
  const values: Record<string, unknown> = {};

  if (params.status) {
    conditions.push('status = @status');
    values.status = params.status;
  }

  if (params.search) {
    const matches = [`product_name LIKE @searchPattern ESCAPE '${LIKE_ESCAPE}'`];
    values.searchPattern = `%${escapeLike(params.search)}%`;

    const orderId = parseOrderNumber(params.search);
    if (orderId !== null) {
      matches.push('id = @searchId');
      values.searchId = orderId;
    }
    conditions.push(`(${matches.join(' OR ')})`);
  }

  return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', values };
}

/** better-sqlite3 implementation of OrderRepository; every query uses bound parameters. */
export class SqliteOrderRepository implements OrderRepository {
  constructor(private readonly db: Database.Database) {}

  async list(params: OrderListParams): Promise<{ records: OrderRecord[]; total: number }> {
    const { where, values } = buildFilter(params);
    const direction = DIRECTION_SQL[params.sortDir];
    const nullsLast = params.sortBy === 'priority' ? ' NULLS LAST' : '';

    const rows = this.db
      .prepare(
        `SELECT ${COLUMNS}, ${PRIORITY_SCORE_SQL} AS priority_score
         FROM orders ${where}
         ORDER BY ${SORT_SQL[params.sortBy]} ${direction}${nullsLast}, id ${direction}
         LIMIT @limit OFFSET @offset`,
      )
      .all({
        ...values,
        today: params.today,
        limit: params.pageSize,
        offset: (params.page - 1) * params.pageSize,
      }) as OrderRow[];

    const total = this.db
      .prepare(`SELECT COUNT(*) FROM orders ${where}`)
      .pluck()
      .get(values) as number;

    return { records: rows.map(toRecord), total };
  }

  async summarize(today: IsoDate): Promise<OrderSummary> {
    const countsByStatus = Object.fromEntries(
      ORDER_STATUSES.map((status) => [status, 0]),
    ) as StatusCounts;

    const rows = this.db
      .prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status')
      .all() as Array<{ status: OrderStatus; count: number }>;
    for (const { status, count } of rows) countsByStatus[status] = count;

    const overdueCount = this.db
      .prepare(
        `SELECT COUNT(*) FROM orders
         WHERE status <> @completed AND due_date < @today`,
      )
      .pluck()
      .get({ completed: 'Completed' satisfies OrderStatus, today }) as number;

    return { countsByStatus, overdueCount };
  }

  async findById(id: number): Promise<OrderRecord | null> {
    const row = this.db.prepare(`SELECT ${COLUMNS} FROM orders WHERE id = ?`).get(id) as
      OrderRow | undefined;
    return row ? toRecord(row) : null;
  }

  async create(input: NewOrderRecord): Promise<OrderRecord> {
    const row = this.db
      .prepare(
        `INSERT INTO orders (product_name, quantity, status, due_date, created_at, updated_at)
         VALUES (@productName, @quantity, @status, @dueDate, @now, @now)
         RETURNING ${COLUMNS}`,
      )
      .get(input) as OrderRow;
    return toRecord(row);
  }

  async updateStatusIfCurrent(
    id: number,
    expected: OrderStatus,
    next: OrderStatus,
    now: string,
  ): Promise<OrderRecord | null> {
    const row = this.db
      .prepare(
        `UPDATE orders SET status = @next, updated_at = @now
         WHERE id = @id AND status = @expected
         RETURNING ${COLUMNS}`,
      )
      .get({ id, expected, next, now }) as OrderRow | undefined;
    return row ? toRecord(row) : null;
  }
}
