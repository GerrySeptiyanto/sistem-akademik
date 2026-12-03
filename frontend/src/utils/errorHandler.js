/**
 * Normalisasi error dari Axios / Laravel REST API / Mock Adapter
 * agar pesan error dan validasi field (422) seragam di seluruh halaman.
 */
export function parseApiError(error, fallbackMessage = 'Terjadi kesalahan pada server.') {
  // Error dari mock adapter atau custom error object
  if (error && error.isAppError) {
    return {
      status: error.status || 400,
      message: error.message || fallbackMessage,
      fieldErrors: error.fieldErrors || {},
    };
  }

  // Error Axios dengan respons dari server
  if (error?.response) {
    const { status, data } = error.response;
    const rawErrors = data?.errors || {};
    const fieldErrors = {};

    Object.entries(rawErrors).forEach(([key, val]) => {
      fieldErrors[key] = Array.isArray(val) ? val[0] : String(val);
    });

    let message = data?.message || fallbackMessage;

    if (status === 401) {
      message = data?.message || 'Sesi login tidak valid atau telah berakhir. Silakan login kembali.';
    } else if (status === 403) {
      message = data?.message || 'Anda tidak memiliki hak akses untuk melakukan tindakan ini.';
    } else if (status === 404) {
      message = data?.message || 'Data yang diminta tidak ditemukan.';
    } else if (status === 422 && !data?.message) {
      message = 'Periksa kembali input Anda. Terdapat data yang tidak valid.';
    } else if (status >= 500) {
      message = 'Terjadi gangguan pada server backend. Silakan coba beberapa saat lagi.';
    }

    return { status, message, fieldErrors };
  }

  // Error jaringan (backend tidak dapat dihubungi)
  if (error?.request) {
    return {
      status: 0,
      message: 'Tidak dapat terhubung ke server API. Periksa koneksi atau konfigurasi VITE_API_BASE_URL.',
      fieldErrors: {},
    };
  }

  return {
    status: 500,
    message: error?.message || fallbackMessage,
    fieldErrors: {},
  };
}
