import type { LoginInput, LoginResponse, UserDto } from '@sudu/shared';
import type { HttpClient } from './http';

export type AuthApi = ReturnType<typeof createAuthApi>;

export function createAuthApi(http: HttpClient) {
  return {
    login: (input: LoginInput) => http.post<LoginResponse>('/api/auth/login', input),
    me: () => http.get<{ user: UserDto }>('/api/auth/me'),
  };
}
