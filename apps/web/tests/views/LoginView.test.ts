import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';
import { authApi } from '../../src/api/client';
import { ApiError } from '../../src/api/http';
import { createAppRouter } from '../../src/router';
import { useAuthStore } from '../../src/stores/auth.store';
import type { DemoAccount } from '../../src/config/demo-accounts';
import LoginView from '../../src/views/LoginView.vue';
import { expectNoAxeViolations } from '../helpers/axe';

vi.mock('../../src/api/client', () => ({
  authApi: { login: vi.fn(), me: vi.fn() },
  ordersApi: {},
  setUnauthorizedHandler: vi.fn(),
}));

let wrapper: ReturnType<typeof mount>;

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'manager',
    label: 'Manager',
    access: 'Full access',
    username: 'manager',
    password: 'Manager#2026',
  },
  {
    role: 'viewer',
    label: 'Viewer',
    access: 'Read-only',
    username: 'viewer',
    password: 'Viewer#2026',
  },
];

async function mountLogin(demoAccounts: DemoAccount[] = []) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createAppRouter(createMemoryHistory());
  await router.push('/login');
  wrapper = mount(LoginView, {
    props: { demoAccounts },
    global: { plugins: [pinia, router] },
    attachTo: document.body,
  });
  return { router };
}

async function fillAndSubmit(username = 'manager', password = 'Manager#2026') {
  await wrapper.find('#login-username').setValue(username);
  await wrapper.find('#login-password').setValue(password);
  await wrapper.find('form').trigger('submit');
}

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(authApi.login).mockReset();
});
afterEach(() => wrapper.unmount());

describe('LoginView', () => {
  it('labels every input', async () => {
    await mountLogin();
    expect(wrapper.find('label[for="login-username"]').text()).toBe('Username');
    expect(wrapper.find('label[for="login-password"]').text()).toBe('Password');
    expect(wrapper.find('#login-username').attributes('autocomplete')).toBe('username');
    expect(wrapper.find('#login-password').attributes('autocomplete')).toBe('current-password');
  });

  it('disables the submit button while signing in', async () => {
    vi.mocked(authApi.login).mockReturnValue(new Promise(() => {}));
    await mountLogin();

    await fillAndSubmit();

    const button = wrapper.find('button[type="submit"]');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.text()).toContain('Signing in');
  });

  it("shows the server's message in an alert when sign-in fails", async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError(401, 'UNAUTHENTICATED', 'Invalid username or password'),
    );
    await mountLogin();

    await fillAndSubmit('manager', 'wrong');
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toContain('Invalid username or password');
  });

  it('checks required fields before calling the API, using the shared schema', async () => {
    await mountLogin();
    await fillAndSubmit('', '');

    expect(authApi.login).not.toHaveBeenCalled();
    const username = wrapper.find('#login-username');
    expect(username.attributes('aria-invalid')).toBe('true');
    const errorId = username.attributes('aria-describedby') ?? '';
    expect(wrapper.find(`#${errorId}`).text()).toBe('Enter your username');
  });

  it('goes to the dashboard after signing in', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      token: 'jwt',
      expiresIn: 60,
      user: { id: 1, username: 'manager', role: 'manager' },
    });
    const { router } = await mountLogin();

    await fillAndSubmit();

    // The dashboard is lazy-loaded, so the navigation finishes after its chunk arrives.
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('dashboard'));
  });

  it('explains an expired session', async () => {
    await mountLogin();
    useAuthStore().logout('expired');
    await flushPromises();
    expect(wrapper.find('[role="status"]').text()).toContain('Your session expired');
  });

  it('has no axe-core accessibility violations, including in its error state', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'UNAUTHENTICATED', 'Nope'));
    await mountLogin();
    await expectNoAxeViolations(wrapper.element);

    await fillAndSubmit('', 'x');
    await flushPromises();
    await expectNoAxeViolations(wrapper.element);
  });

  describe('demo accounts', () => {
    it('signs in with a demo account in one click', async () => {
      vi.mocked(authApi.login).mockResolvedValue({
        token: 't',
        expiresIn: 3600,
        user: { id: 2, username: 'viewer', role: 'viewer' },
      });
      const { router } = await mountLogin(DEMO_ACCOUNTS);

      await wrapper.get('button[aria-label="Sign in as Viewer"]').trigger('click');
      await flushPromises();

      expect(authApi.login).toHaveBeenCalledWith({ username: 'viewer', password: 'Viewer#2026' });
      expect(router.currentRoute.value.path).toBe('/');
    });

    it('fills the form with the chosen account, so the credentials stay visible', async () => {
      vi.mocked(authApi.login).mockReturnValue(new Promise(() => {}));
      await mountLogin(DEMO_ACCOUNTS);

      await wrapper.get('button[aria-label="Sign in as Manager"]').trigger('click');

      expect((wrapper.get('#login-username').element as HTMLInputElement).value).toBe('manager');
      expect((wrapper.get('#login-password').element as HTMLInputElement).value).toBe(
        'Manager#2026',
      );
    });

    it('shows no demo panel when no accounts are configured', async () => {
      await mountLogin([]);
      expect(wrapper.find('[data-test="demo-accounts"]').exists()).toBe(false);
    });
  });
});
