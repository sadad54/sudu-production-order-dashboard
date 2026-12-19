import { readonly, ref } from 'vue';

export const THEMES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEMES)[number];

const STORAGE_KEY = 'sudu.theme';

function readStoredTheme(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return THEMES.find((theme) => theme === stored) ?? 'system';
  } catch {
    return 'system'; // storage can be blocked (e.g. strict privacy settings)
  }
}

/** 'system' removes the attribute, so the CSS falls back to prefers-color-scheme. */
function applyTheme(theme: ThemePreference): void {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
}

// One shared preference for the whole app, applied as soon as the module loads.
const theme = ref<ThemePreference>(readStoredTheme());
applyTheme(theme.value);

export function useTheme() {
  function setTheme(next: ThemePreference): void {
    theme.value = next;
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies for this visit.
    }
  }
  return { theme: readonly(theme), setTheme };
}
