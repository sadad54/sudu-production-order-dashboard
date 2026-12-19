const KEY = 'sudu.token';

/**
 * Where the JWT lives between page loads. sessionStorage, not localStorage: the token is
 * scoped to one tab and disappears when it closes, which shortens its exposure window.
 */
export const tokenStorage = {
  get: (): string | null => sessionStorage.getItem(KEY),
  set: (token: string): void => sessionStorage.setItem(KEY, token),
  clear: (): void => sessionStorage.removeItem(KEY),
};
