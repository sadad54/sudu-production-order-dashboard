import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';
import { authApi } from '../../src/api/client';
import { ApiError } from '../../src/api/http';
import { createAppRouter } from '../../src/router';
import { useAuthStore } from '../../src/stores/auth.store';
import LoginView from '../../src/views/LoginView.vue';
import { expectNoAxeViolations } from '../helpers/axe';

vi.mock('../../src/api/client', () => ({
  authApi: { login: vi.fn(), me: vi.fn() },
  ordersApi: {},
  setUnauthorizedHandler: vi.fn(),
}));

let wrapper: ReturnType<typeof mount>;

async function mountLogin() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createAppRouter(createMemoryHistory());
  await router.push('/login');
  wrapper = mount(LoginView, { global: { plugins: [pinia, router] }, attachTo: document.body });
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
});
