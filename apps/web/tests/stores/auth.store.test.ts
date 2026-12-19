import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '../../src/api/client';
import { ApiError } from '../../src/api/http';
import { tokenStorage } from '../../src/services/token-storage';
import { SESSION_EXPIRED_MESSAGE, useAuthStore } from '../../src/stores/auth.store';

vi.mock('../../src/api/client', () => ({
  authApi: { login: vi.fn(), me: vi.fn() },
  ordersApi: {},
  setUnauthorizedHandler: vi.fn(),
}));

const manager = { id: 1, username: 'manager', role: 'manager' as const };
const viewer = { id: 2, username: 'viewer', role: 'viewer' as const };

beforeEach(() => {
  setActivePinia(createPinia());
  sessionStorage.clear();
  vi.mocked(authApi.login).mockReset();
  vi.mocked(authApi.me).mockReset();
});

describe('auth store', () => {
  it('login stores the token and the user', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt', expiresIn: 60, user: manager });
    const auth = useAuthStore();

    await auth.login({ username: 'manager', password: 'pw' });

    expect(tokenStorage.get()).toBe('jwt');
    expect(auth.user).toEqual(manager);
    expect(auth.isAuthenticated).toBe(true);
    expect(auth.isManager).toBe(true);
  });

  it('a viewer is signed in but is not a manager', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt', expiresIn: 60, user: viewer });
    const auth = useAuthStore();
    await auth.login({ username: 'viewer', password: 'pw' });
    expect(auth.isManager).toBe(false);
  });

  it("logout('expired') clears the session and explains why", () => {
    tokenStorage.set('jwt');
    const auth = useAuthStore();
    auth.user = manager;

    auth.logout('expired');

    expect(tokenStorage.get()).toBeNull();
    expect(auth.user).toBeNull();
    expect(auth.sessionMessage).toBe(SESSION_EXPIRED_MESSAGE);
    expect(SESSION_EXPIRED_MESSAGE).toBe('Your session expired. Please sign in again.');
  });

  it('a manual logout shows no message', () => {
    const auth = useAuthStore();
    auth.logout();
    expect(auth.sessionMessage).toBeNull();
  });

  it('restoreSession loads the user for a stored token', async () => {
    tokenStorage.set('jwt');
    vi.mocked(authApi.me).mockResolvedValue({ user: manager });
    const auth = useAuthStore();

    await auth.restoreSession();

    expect(auth.user).toEqual(manager);
    expect(auth.restoring).toBe(false);
  });

  it('restoreSession with an invalid token clears it', async () => {
    tokenStorage.set('stale');
    vi.mocked(authApi.me).mockRejectedValue(new ApiError(401, 'UNAUTHENTICATED', 'expired'));
    const auth = useAuthStore();

    await auth.restoreSession();

    expect(tokenStorage.get()).toBeNull();
    expect(auth.isAuthenticated).toBe(false);
  });

  it('restoreSession does not call the API when there is no token', async () => {
    await useAuthStore().restoreSession();
    expect(authApi.me).not.toHaveBeenCalled();
  });
});
