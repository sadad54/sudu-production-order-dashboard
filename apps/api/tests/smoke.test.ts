import { ORDER_STATUSES } from '@sudu/shared';

describe('@sudu/api workspace wiring', () => {
  it('resolves @sudu/shared from the API test runner', () => {
    expect(ORDER_STATUSES).toContain('Pending');
  });
});
