import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { LoginInput, RegisterInput } from '@tourpulse/shared';
import * as authApi from '../api/auth.js';
import * as meApi from '../api/me.js';
import { setOnAuthFailure } from '../api/client.js';
import type { UserDTO } from '../api/types.js';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthContextValue = {
  user: UserDTO | null;
  status: AuthStatus;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<UserDTO | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setOnAuthFailure(() => {
      setUser(null);
      setStatus('unauthenticated');
    });

    authApi
      .refresh()
      .then((refreshedUser) => {
        setUser(refreshedUser);
        setStatus('authenticated');
      })
      .catch(() => setStatus('unauthenticated'));
  }, []);

  const login: AuthContextValue['login'] = async (input) => {
    const loggedInUser = await authApi.login(input);
    setUser(loggedInUser);
    setStatus('authenticated');
  };

  const register: AuthContextValue['register'] = async (input) => {
    const newUser = await authApi.register(input);
    setUser(newUser);
    setStatus('authenticated');
  };

  const logout: AuthContextValue['logout'] = async () => {
    await authApi.logout();
    // Coded lockbox/gate values must not linger in the offline cache after logout.
    if ('caches' in window) await caches.delete('api-read').catch(() => {});
    queryClient.clear();
    setUser(null);
    setStatus('unauthenticated');
  };

  const refetchUser: AuthContextValue['refetchUser'] = async () => {
    setUser(await meApi.getMe());
  };

  return <AuthContext.Provider value={{ user, status, login, register, logout, refetchUser }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
