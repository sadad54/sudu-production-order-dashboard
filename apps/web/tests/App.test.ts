import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';
import App from '../src/App.vue';
import { createAppRouter } from '../src/router';
import { expectNoAxeViolations } from './helpers/axe';

vi.mock('../src/api/client', () => ({
  authApi: { login: vi.fn(), me: vi.fn() },
  ordersApi: {},
  setUnauthorizedHandler: vi.fn(),
}));

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea';

describe('App shell', () => {
  it('makes the skip link the first tab stop, pointing at the main landmark', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const router = createAppRouter(createMemoryHistory());
    await router.push('/login');
    const wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
    await flushPromises();

    const first = wrapper.element.querySelector(FOCUSABLE);
    expect(first?.getAttribute('href')).toBe('#main-content');
    expect(wrapper.find('main#main-content').exists()).toBe(true);
    await expectNoAxeViolations(wrapper.element);
    wrapper.unmount();
  });
});
