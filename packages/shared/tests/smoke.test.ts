import { SHARED_PACKAGE_NAME } from '../src';

describe('@sudu/shared package', () => {
  it('exposes its public entry point', () => {
    expect(SHARED_PACKAGE_NAME).toBe('@sudu/shared');
  });
});
