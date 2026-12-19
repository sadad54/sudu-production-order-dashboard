import { toOrderDto } from '../../../src/modules/orders/order.mapper';
import type { OrderRecord } from '../../../src/modules/orders/order.repository';

const record: OrderRecord = {
  id: 42,
  productName: 'Hydraulic Pump',
  quantity: 750,
  status: 'Pending',
  dueDate: '2026-12-19',
  createdAt: '2026-12-18T09:00:00.000Z',
  updatedAt: '2026-12-18T09:00:00.000Z',
};

describe('toOrderDto', () => {
  it('adds the display order number and the priority', () => {
    expect(toOrderDto(record, '2026-12-18')).toEqual({
      ...record,
      orderNumber: 'PO-00042',
      priority: { score: 86, level: 'High' },
    });
  });

  it('gives completed orders no priority', () => {
    expect(toOrderDto({ ...record, status: 'Completed' }, '2026-12-18').priority).toBeNull();
  });
});
