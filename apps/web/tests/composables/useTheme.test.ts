import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  vi.resetModules();
});

const load = async () => (await import('../../src/composables/useTheme')).useTheme();

describe('useTheme', () => {
  it('follows the system setting by default', async () => {
    const { theme } = await load();
    expect(theme.value).toBe('system');
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('applies and remembers an explicit choice', async () => {
    const { setTheme } = await load();
    setTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('sudu.theme')).toBe('dark');

    const reloaded = await load();
    expect(reloaded.theme.value).toBe('dark');
  });

  it('ignores a corrupted stored value', async () => {
    localStorage.setItem('sudu.theme', 'neon-pink');
    expect((await load()).theme.value).toBe('system');
  });
});
