import { describe, expect, it } from 'vitest';
import { ORDER_STATUSES } from '@sudu/shared';

describe('@sudu/web workspace wiring', () => {
  it('resolves @sudu/shared from the web test runner', () => {
    expect(ORDER_STATUSES).toContain('Pending');
  });
});
