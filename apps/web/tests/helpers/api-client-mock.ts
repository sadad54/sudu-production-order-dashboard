import { vi } from 'vitest';

/** Stand-in for src/api/client in tests: `vi.mock('…/api/client', () => import('…/api-client-mock'))`. */
export const authApi = { login: vi.fn(), me: vi.fn() };
export const ordersApi = { list: vi.fn(), create: vi.fn(), updateStatus: vi.fn() };
export const setUnauthorizedHandler = vi.fn();
