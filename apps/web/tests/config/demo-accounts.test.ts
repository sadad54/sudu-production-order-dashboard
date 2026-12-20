import { describe, expect, it } from 'vitest';
import { readDemoAccounts } from '../../src/config/demo-accounts';

const FULL_ENV = {
  VITE_DEMO_MANAGER_USERNAME: 'manager',
  VITE_DEMO_MANAGER_PASSWORD: 'Manager#2026',
  VITE_DEMO_VIEWER_USERNAME: 'viewer',
  VITE_DEMO_VIEWER_PASSWORD: 'Viewer#2026',
};

describe('readDemoAccounts', () => {
  it('returns the manager and viewer accounts, manager first', () => {
    expect(readDemoAccounts(FULL_ENV)).toEqual([
      expect.objectContaining({ role: 'manager', username: 'manager', password: 'Manager#2026' }),
      expect.objectContaining({ role: 'viewer', username: 'viewer', password: 'Viewer#2026' }),
    ]);
  });

  it('leaves out an account whose username or password is missing', () => {
    const accounts = readDemoAccounts({ ...FULL_ENV, VITE_DEMO_VIEWER_PASSWORD: '' });
    expect(accounts.map((a) => a.role)).toEqual(['manager']);
  });

  it('returns nothing when no demo accounts are configured, so the panel stays hidden', () => {
    expect(readDemoAccounts({})).toEqual([]);
  });
});
