import { ENDPOINTS } from '../config/endpoints';
import { env } from '../config/env';
import { mockAdapter } from '../mocks/mockAdapter';
import {
  apiClient,
  clearAuthStorage,
  ensureSanctumCsrfCookie,
  setStoredToken,
  setStoredUser,
  unwrapData,
} from './apiClient';

export const authService = {
  async login(credentials) {
    if (env.useMockApi) {
      const data = await mockAdapter.login(credentials);
      setStoredToken(data.token);
      setStoredUser(data.user);
      return data;
    }

    await ensureSanctumCsrfCookie();
    const response = await apiClient.post(ENDPOINTS.auth.login, credentials);
    const data = unwrapData(response);
    const token = data?.token || data?.access_token || null;
    const user = data?.user || data;

    if (token) setStoredToken(token);
    if (user) setStoredUser(user);
    return { token, user };
  },

  async logout() {
    try {
      if (env.useMockApi) {
        await mockAdapter.logout();
      } else {
        await apiClient.post(ENDPOINTS.auth.logout);
      }
    } finally {
      clearAuthStorage();
    }
  },

  async me() {
    if (env.useMockApi) {
      const user = await mockAdapter.me();
      setStoredUser(user);
      return user;
    }

    const response = await apiClient.get(ENDPOINTS.auth.me);
    const user = unwrapData(response);
    setStoredUser(user);
    return user;
  },
};
