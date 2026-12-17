import { describe, expect, it } from 'vitest';
import { SHARED_PACKAGE_NAME } from '@sudu/shared';

describe('@sudu/web workspace wiring', () => {
  it('resolves @sudu/shared from the web test runner', () => {
    expect(SHARED_PACKAGE_NAME).toBe('@sudu/shared');
  });
});
