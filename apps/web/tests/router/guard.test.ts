import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';
import { createAppRouter, safeRedirect } from '../../src/router';
import { useAuthStore } from '../../src/stores/auth.store';

vi.mock('../../src/api/client', () => ({
  authApi: { login: vi.fn(), me: vi.fn() },
  ordersApi: {},
  setUnauthorizedHandler: vi.fn(),
}));

beforeEach(() => {
  setActivePinia(createPinia());
  sessionStorage.clear();
});

describe('route guard', () => {
  it('sends a signed-out user from the dashboard to the login page', async () => {
    const router = createAppRouter(createMemoryHistory());
    await router.push('/');
    expect(router.currentRoute.value.name).toBe('login');
  });

  it('remembers where a signed-out user was going (filters included)', async () => {
    const router = createAppRouter(createMemoryHistory());
    await router.push('/?status=Pending&page=2');
    expect(router.currentRoute.value.query.redirect).toBe('/?status=Pending&page=2');
  });

  it('sends a signed-in user away from the login page', async () => {
    useAuthStore().user = { id: 1, username: 'manager', role: 'manager' };
    const router = createAppRouter(createMemoryHistory());
    await router.push('/login');
    expect(router.currentRoute.value.name).toBe('dashboard');
  });

  it('restores the session only once, however many navigations happen', async () => {
    const auth = useAuthStore();
    const restore = vi.spyOn(auth, 'restoreSession');
    const router = createAppRouter(createMemoryHistory());
    await router.push('/login');
    await router.push('/');
    expect(restore).toHaveBeenCalledTimes(1);
  });
});

describe('safeRedirect', () => {
  it.each([
    ['/?status=Pending', '/?status=Pending'],
    [undefined, '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    [['/a', '/b'], '/'],
  ])('%j → %s', (input, expected) => {
    expect(safeRedirect(input)).toBe(expected);
  });
});
