import { SHARED_PACKAGE_NAME } from '@sudu/shared';

describe('@sudu/api workspace wiring', () => {
  it('resolves @sudu/shared from the API test runner', () => {
    expect(SHARED_PACKAGE_NAME).toBe('@sudu/shared');
  });
});
