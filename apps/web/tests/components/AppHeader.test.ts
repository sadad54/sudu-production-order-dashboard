import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';
import type { UserDto } from '@sudu/shared';
import { authApi } from '../../src/api/client';
import AppHeader from '../../src/components/layout/AppHeader.vue';
import { createAppRouter } from '../../src/router';
import { tokenStorage } from '../../src/services/token-storage';
import { useAuthStore } from '../../src/stores/auth.store';
import { expectNoAxeViolations } from '../helpers/axe';

vi.mock('../../src/api/client', () => ({
  authApi: { login: vi.fn(), me: vi.fn() },
  ordersApi: {},
  setUnauthorizedHandler: vi.fn(),
}));

let wrapper: ReturnType<typeof mount>;

async function mountAs(user: UserDto) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useAuthStore().user = user;
  // If a token is stored, the guard restores the session from /me: answer with the same user.
  vi.mocked(authApi.me).mockResolvedValue({ user });
  const router = createAppRouter(createMemoryHistory());
  await router.push('/');
  wrapper = mount(AppHeader, { global: { plugins: [pinia, router] }, attachTo: document.body });
  return { router };
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => wrapper.unmount());

describe('AppHeader', () => {
  it('tells a viewer their access is view-only', async () => {
    await mountAs({ id: 2, username: 'viewer', role: 'viewer' });
    expect(wrapper.text()).toContain('View-only access');
    expect(wrapper.text()).not.toContain('Manager');
  });

  it('shows the manager role to a manager', async () => {
    await mountAs({ id: 1, username: 'manager', role: 'manager' });
    expect(wrapper.text()).toContain('Manager');
    expect(wrapper.text()).not.toContain('View-only access');
  });

  it('logs out: clears the session and goes to the sign-in page', async () => {
    tokenStorage.set('jwt');
    const { router } = await mountAs({ id: 1, username: 'manager', role: 'manager' });

    const logoutButton = wrapper.findAll('button').find((b) => b.text().includes('Log out'));
    expect(logoutButton, 'the Log out button must be rendered').toBeDefined();
    await logoutButton?.trigger('click');
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('login'));

    expect(tokenStorage.get()).toBeNull();
    expect(useAuthStore().sessionMessage).toBeNull();
  });

  it('marks the chosen theme as pressed', async () => {
    await mountAs({ id: 1, username: 'manager', role: 'manager' });
    await wrapper.find('[aria-label="Dark theme"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[aria-label="Dark theme"]').attributes('aria-pressed')).toBe('true');
    expect(wrapper.find('[aria-label="Light theme"]').attributes('aria-pressed')).toBe('false');
  });

  it('has no axe-core accessibility violations', async () => {
    await mountAs({ id: 2, username: 'viewer', role: 'viewer' });
    await expectNoAxeViolations(wrapper.element);
  });
});
