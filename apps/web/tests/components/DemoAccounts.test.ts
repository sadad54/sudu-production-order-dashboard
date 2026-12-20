import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import DemoAccounts from '../../src/components/auth/DemoAccounts.vue';
import type { DemoAccount } from '../../src/config/demo-accounts';
import { expectNoAxeViolations } from '../helpers/axe';

const ACCOUNTS: DemoAccount[] = [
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

let wrapper: ReturnType<typeof mount>;
afterEach(() => wrapper.unmount());

describe('DemoAccounts', () => {
  it('shows each account with its access level, username and password as text', () => {
    wrapper = mount(DemoAccounts, { props: { accounts: ACCOUNTS }, attachTo: document.body });
    const text = wrapper.text();
    for (const value of [
      'Manager',
      'Full access',
      'manager',
      'Manager#2026',
      'Viewer',
      'Read-only',
      'Viewer#2026',
    ]) {
      expect(text).toContain(value);
    }
  });

  it('emits the chosen account from its sign-in button', async () => {
    wrapper = mount(DemoAccounts, { props: { accounts: ACCOUNTS }, attachTo: document.body });

    await wrapper.get('button[aria-label="Sign in as Viewer"]').trigger('click');

    expect(wrapper.emitted('use')).toEqual([[ACCOUNTS[1]]]);
  });

  it('disables the buttons while a sign-in is in progress', () => {
    wrapper = mount(DemoAccounts, {
      props: { accounts: ACCOUNTS, disabled: true },
      attachTo: document.body,
    });
    for (const button of wrapper.findAll('button')) {
      expect(button.attributes('disabled')).toBeDefined();
    }
  });

  it('has no accessibility violations', async () => {
    wrapper = mount(DemoAccounts, { props: { accounts: ACCOUNTS }, attachTo: document.body });
    await expectNoAxeViolations(wrapper.element);
  });
});
