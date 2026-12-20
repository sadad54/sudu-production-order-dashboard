import type { Role } from '@sudu/shared';

/** A sign-in account shown on the login screen so reviewers can try each role in one click. */
export interface DemoAccount {
  role: Role;
  label: string;
  /** Plain-language access level, e.g. "Read-only". */
  access: string;
  username: string;
  password: string;
}

type Env = Readonly<Record<string, string | boolean | undefined>>;

const DEMO_ROLES: ReadonlyArray<Omit<DemoAccount, 'username' | 'password'> & { envKey: string }> = [
  { role: 'manager', label: 'Manager', access: 'Full access', envKey: 'MANAGER' },
  { role: 'viewer', label: 'Viewer', access: 'Read-only', envKey: 'VIEWER' },
];

const text = (value: string | boolean | undefined): string =>
  typeof value === 'string' ? value.trim() : '';

/**
 * Demo credentials come from build-time variables (VITE_DEMO_<ROLE>_USERNAME / _PASSWORD), never
 * from source code. They are throwaway accounts that must match the API's seed variables.
 * An account with a missing value is left out, and with none configured the panel is hidden.
 */
export function readDemoAccounts(env: Env): DemoAccount[] {
  return DEMO_ROLES.flatMap(({ envKey, ...account }) => {
    const username = text(env[`VITE_DEMO_${envKey}_USERNAME`]);
    const password = text(env[`VITE_DEMO_${envKey}_PASSWORD`]);
    return username && password ? [{ ...account, username, password }] : [];
  });
}

export const demoAccounts: readonly DemoAccount[] = readDemoAccounts(import.meta.env);
