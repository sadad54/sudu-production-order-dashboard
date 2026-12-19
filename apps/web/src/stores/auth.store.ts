import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { LoginInput, UserDto } from '@sudu/shared';
import { authApi } from '../api/client';
import { tokenStorage } from '../services/token-storage';

export const SESSION_EXPIRED_MESSAGE = 'Your session expired. Please sign in again.';
export type LogoutReason = 'expired' | 'manual';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserDto | null>(null);
  const restoring = ref(false);
  /** Shown on the sign-in page to explain why the user is there (e.g. an expired session). */
  const sessionMessage = ref<string | null>(null);

  const isAuthenticated = computed(() => user.value !== null);
  const isManager = computed(() => user.value?.role === 'manager');

  async function login(input: LoginInput): Promise<void> {
    const response = await authApi.login(input);
    tokenStorage.set(response.token);
    user.value = response.user;
    sessionMessage.value = null;
  }

  function logout(reason: LogoutReason = 'manual'): void {
    tokenStorage.clear();
    user.value = null;
    sessionMessage.value = reason === 'expired' ? SESSION_EXPIRED_MESSAGE : null;
  }

  /** After a page reload: turns a stored token back into a signed-in user, or discards it. */
  async function restoreSession(): Promise<void> {
    if (!tokenStorage.get()) return;
    restoring.value = true;
    try {
      user.value = (await authApi.me()).user;
    } catch {
      tokenStorage.clear();
      user.value = null;
    } finally {
      restoring.value = false;
    }
  }

  return {
    user,
    restoring,
    sessionMessage,
    isAuthenticated,
    isManager,
    login,
    logout,
    restoreSession,
  };
});
