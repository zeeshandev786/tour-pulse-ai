import type { LoginInput, RegisterInput } from '@tourpulse/shared';
import { api, setAccessToken } from './client.js';
import type { UserDTO } from './types.js';

type AuthResponse = { accessToken: string; user: UserDTO };

export async function register(input: RegisterInput): Promise<UserDTO> {
  const res = await api.post<AuthResponse>('/auth/register', input);
  setAccessToken(res.accessToken);
  return res.user;
}

export async function login(input: LoginInput): Promise<UserDTO> {
  const res = await api.post<AuthResponse>('/auth/login', input);
  setAccessToken(res.accessToken);
  return res.user;
}

export async function refresh(): Promise<UserDTO> {
  const res = await api.post<AuthResponse>('/auth/refresh');
  setAccessToken(res.accessToken);
  return res.user;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
  setAccessToken(null);
}

export function forgotPassword(email: string): Promise<void> {
  return api.post('/auth/forgot-password', { email });
}

export function resetPassword(token: string, password: string): Promise<void> {
  return api.post('/auth/reset-password', { token, password });
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const res = await api.post<{ accessToken: string }>('/auth/change-password', {
    currentPassword,
    newPassword,
  });
  setAccessToken(res.accessToken);
}
