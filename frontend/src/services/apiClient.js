import axios from 'axios';
import { ENDPOINTS } from '../config/endpoints';
import { env } from '../config/env';

const TOKEN_STORAGE_KEY = 'siakad_auth_token';
const USER_STORAGE_KEY = 'siakad_auth_user';

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(callback) {
  unauthorizedHandler = callback;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_STORAGE_KEY);
  }
}

export function clearAuthStorage() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

/**
 * Instance Axios utama untuk integrasi REST API Laravel + Sanctum.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  withCredentials: env.authMode === 'cookie',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (env.authMode === 'token') {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isLoginRequest = error?.config?.url?.includes(ENDPOINTS.auth.login);

    if (status === 401 && !isLoginRequest) {
      clearAuthStorage();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }
    return Promise.reject(error);
  },
);

/**
 * Mengambil CSRF cookie jika backend menggunakan Laravel Sanctum SPA mode.
 */
export async function ensureSanctumCsrfCookie() {
  if (env.authMode !== 'cookie') return;
  await axios.get(`${env.sanctumBaseUrl}${ENDPOINTS.auth.csrfCookie}`, {
    withCredentials: true,
    headers: { Accept: 'application/json' },
  });
}

/**
 * Menyeragamkan pembacaan payload Laravel Resource / JSON wrapper (`{ data: ... }` atau langsung array/object).
 */
export function unwrapData(response) {
  const payload = response?.data;
  if (payload && typeof payload === 'object' && 'data' in payload && !Array.isArray(payload)) {
    return payload.data;
  }
  return payload;
}
