import request from 'supertest';
import { createTestApp, type TestApp } from '../../helpers/test-app';
import { errorFields, expectApiError } from '../../helpers/api-assertions';

/* The test app's clock says today is 2026-12-18. */
const VALID_ORDER = {
  productName: 'Hydraulic Gear Pump HP-200',
  quantity: 750,
  dueDate: '2026-12-19',
};

let t: TestApp;
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeEach(async () => {
  t = await createTestApp();
});

const createOrder = (body: object, token = t.managerToken) =>
  request(t.app).post('/api/orders').set(auth(token)).send(body);
const listOrders = (query = '', token = t.managerToken) =>
  request(t.app).get(`/api/orders${query}`).set(auth(token));
const patchOrder = (id: number | string, body: object, token = t.managerToken) =>
  request(t.app).patch(`/api/orders/${id}`).set(auth(token)).send(body);

describe('GET /api/orders', () => {
  it('returns an empty first page with zeroed counts', async () => {
    const res = await listOrders();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [],
      meta: {
        page: 1,
        pageSize: 10,
        total: 0,
        totalPages: 1,
        countsByStatus: { Pending: 0, 'In Progress': 0, Completed: 0 },
        overdueCount: 0,
      },
    });
  });

  it('lists created orders, most urgent first by default', async () => {
    await createOrder({ productName: 'Conveyor Belt', quantity: 2000, dueDate: '2027-02-16' }); // 37
    await createOrder(VALID_ORDER); // 86
    await createOrder({ productName: 'Servo Motor Housing', quantity: 100, dueDate: '2026-12-28' }); // 50

    const res = await listOrders();

    expect(res.status).toBe(200);
    expect(res.body.data.map((o: { productName: string }) => o.productName)).toEqual([
      'Hydraulic Gear Pump HP-200',
      'Servo Motor Housing',
      'Conveyor Belt',
    ]);
    expect(res.body.data[0].priority).toEqual({ score: 86, level: 'High' });
    expect(res.body.meta.countsByStatus.Pending).toBe(3);
  });

  it('rejects a page size above the maximum', async () => {
    const res = await listOrders('?pageSize=101');
    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect(errorFields(res)).toEqual(['pageSize']);
  });

  it('rejects an unknown status filter', async () => {
    const res = await listOrders('?status=Done');
    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect(errorFields(res)).toEqual(['status']);
  });

  it('lets a viewer read the list', async () => {
    expect((await listOrders('', t.viewerToken)).status).toBe(200);
  });

  it('requires a signed-in user', async () => {
    expectApiError(await request(t.app).get('/api/orders'), 401, 'UNAUTHENTICATED');
  });
});

describe('POST /api/orders', () => {
  it('creates a Pending order and points to it with a Location header', async () => {
    const res = await createOrder(VALID_ORDER);

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe('/api/orders/1');
    expect(res.body).toMatchObject({
      id: 1,
      orderNumber: 'PO-00001',
      ...VALID_ORDER,
      status: 'Pending',
      priority: { score: 86, level: 'High' },
    });
  });

  it('keeps the new order, so it appears on the next list', async () => {
    await createOrder(VALID_ORDER);
    const res = await listOrders();
    expect(res.body.meta.total).toBe(1);
    expect(res.body.data[0].productName).toBe(VALID_ORDER.productName);
  });

  it.each([
    ['a zero quantity', { quantity: 0 }, 'quantity'],
    ['an impossible date', { dueDate: '2027-02-30' }, 'dueDate'],
    ['a due date in the past', { dueDate: '2026-12-17' }, 'dueDate'],
    ['a blank product name', { productName: '   ' }, 'productName'],
  ])('rejects %s, naming the field', async (_label, override, field) => {
    const res = await createOrder({ ...VALID_ORDER, ...override });
    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect(errorFields(res)).toEqual([field]);
  });

  it('refuses to let the client choose the status', async () => {
    const res = await createOrder({ ...VALID_ORDER, status: 'Completed' });
    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect((await listOrders()).body.meta.total).toBe(0);
  });

  it('is forbidden for a viewer, and nothing is saved', async () => {
    expectApiError(await createOrder(VALID_ORDER, t.viewerToken), 403, 'FORBIDDEN');
    expect((await listOrders()).body.meta.total).toBe(0);
  });
});

describe('PATCH /api/orders/:id', () => {
  beforeEach(async () => {
    await createOrder(VALID_ORDER);
  });

  it('moves an order along the workflow', async () => {
    const res = await patchOrder(1, { status: 'In Progress' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, status: 'In Progress' });
  });

  it('rejects a status that does not exist', async () => {
    const res = await patchOrder(1, { status: 'Done' });
    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect(errorFields(res)).toEqual(['status']);
  });

  it('refuses to reopen a completed order with 409', async () => {
    await patchOrder(1, { status: 'In Progress' });
    await patchOrder(1, { status: 'Completed' });

    const res = await patchOrder(1, { status: 'Pending' });

    expectApiError(res, 409, 'INVALID_STATUS_TRANSITION');
    expect(res.body.error.message).toBe('Cannot change status from Completed to Pending');
  });

  it('answers 404 for an order that does not exist', async () => {
    const res = await patchOrder(999, { status: 'In Progress' });
    expectApiError(res, 404, 'NOT_FOUND');
    // Distinguishes the order lookup from the catch-all 'No route for ...' 404.
    expect(res.body.error.message).toBe('Order not found');
  });

  it('answers 400 for an id that is not a number', async () => {
    const res = await patchOrder('abc', { status: 'In Progress' });
    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect(errorFields(res)).toEqual(['id']);
  });

  it('is forbidden for a viewer, and the order is unchanged', async () => {
    expectApiError(await patchOrder(1, { status: 'In Progress' }, t.viewerToken), 403, 'FORBIDDEN');
    expect((await listOrders()).body.data[0].status).toBe('Pending');
  });
});
