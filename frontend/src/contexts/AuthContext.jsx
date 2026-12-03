import { createContext, useCallback, useEffect, useState } from 'react';
import { env } from '../config/env';
import { useToast } from '../hooks/useToast';
import {
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  registerUnauthorizedHandler,
} from '../services/apiClient';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [initializing, setInitializing] = useState(true);
  const toast = useToast();

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
      toast.warning('Sesi login Anda telah berakhir. Silakan masuk kembali.');
    });
  }, [toast]);

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      const hasToken = Boolean(getStoredToken());
      const hasStoredUser = Boolean(getStoredUser());

      if (!hasToken && env.authMode === 'token' && !env.useMockApi) {
        if (active) setInitializing(false);
        return;
      }

      if (!hasStoredUser && env.useMockApi) {
        if (active) setInitializing(false);
        return;
      }

      try {
        const freshUser = await authService.me();
        if (active) setUser(freshUser);
      } catch {
        clearAuthStorage();
        if (active) setUser(null);
      } finally {
        if (active) setInitializing(false);
      }
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
