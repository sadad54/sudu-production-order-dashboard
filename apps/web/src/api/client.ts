import { tokenStorage } from '../services/token-storage';
import { createAuthApi } from './auth.api';
import { createHttpClient } from './http';
import { createOrdersApi } from './orders.api';

/*
 * The app's single HTTP client. What a 401 should do (log out and go to sign-in) involves the
 * store and router, so main.ts supplies it; this module stays free of UI dependencies.
 */
let handleUnauthorized: () => void = () => {};

export function setUnauthorizedHandler(handler: () => void): void {
  handleUnauthorized = handler;
}

const http = createHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  getToken: tokenStorage.get,
  onUnauthorized: () => handleUnauthorized(),
});

export const authApi = createAuthApi(http);
export const ordersApi = createOrdersApi(http);
