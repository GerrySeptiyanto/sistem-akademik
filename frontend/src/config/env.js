/**
 * Konfigurasi environment frontend SIAKAD.
 * Seluruh alamat API dan mode integrasi dibaca dari variabel Vite (.env).
 */
export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'SIAKAD',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api').replace(/\/+$/, ''),
  sanctumBaseUrl: (import.meta.env.VITE_SANCTUM_BASE_URL || 'http://localhost:8000').replace(/\/+$/, ''),
  authMode: import.meta.env.VITE_AUTH_MODE || 'token',
  useMockApi: String(import.meta.env.VITE_USE_MOCK_API ?? 'true').toLowerCase() === 'true',
};
