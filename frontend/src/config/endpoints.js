/**
 * Daftar path endpoint REST API backend.
 *
 * CATATAN PENTING:
 * Path di bawah ini adalah placeholder konvensional Laravel REST API.
 * Jangan menganggap path ini final — sesuaikan setiap path dengan
 * dokumentasi resmi endpoint yang dibuat oleh anggota backend.
 */
export const ENDPOINTS = {
  // Autentikasi (Laravel Sanctum)
  auth: {
    csrfCookie: '/sanctum/csrf-cookie',
    login: '/login',
    logout: '/logout',
    me: '/me',
  },

  // Admin — Data Master & Pengaturan (UC-A01 s.d. UC-A08)
  admin: {
    dashboard: '/admin/dashboard',
    users: '/admin/users',
    userDetail: (id) => `/admin/users/${id}`,
    fakultas: '/admin/fakultas',
    fakultasDetail: (id) => `/admin/fakultas/${id}`,
    prodi: '/admin/prodi',
    prodiDetail: (id) => `/admin/prodi/${id}`,
    mahasiswa: '/admin/mahasiswa',
    mahasiswaDetail: (id) => `/admin/mahasiswa/${id}`,
    dosen: '/admin/dosen',
    dosenDetail: (id) => `/admin/dosen/${id}`,
    mataKuliah: '/admin/mata-kuliah',
    mataKuliahDetail: (id) => `/admin/mata-kuliah/${id}`,
    periode: '/admin/periode',
    periodeDetail: (id) => `/admin/periode/${id}`,
    kelas: '/admin/kelas',
    kelasDetail: (id) => `/admin/kelas/${id}`,
    jadwalKrs: '/admin/jadwal-krs',
    jadwalKrsDetail: (id) => `/admin/jadwal-krs/${id}`,
    skalaNilai: '/admin/skala-nilai',
    skalaNilaiDetail: (id) => `/admin/skala-nilai/${id}`,
  },

  // Mahasiswa — KRS, Jadwal, Nilai, Absensi (UC-M01 s.d. UC-M06)
  mahasiswa: {
    dashboard: '/mahasiswa/dashboard',
    profil: '/mahasiswa/profil',
    kelasTersedia: '/mahasiswa/kelas-tersedia',
    krs: '/mahasiswa/krs',
    ambilKelas: '/mahasiswa/krs/ambil',
    batalkanKelas: (idKrsDetail) => `/mahasiswa/krs/${idKrsDetail}/batal`,
    jadwal: '/mahasiswa/jadwal',
    nilai: '/mahasiswa/nilai',
    absensi: '/mahasiswa/absensi',
  },

  // Dosen — Kelas, Peserta, Pertemuan, Absensi, Nilai (UC-D01 s.d. UC-D05)
  dosen: {
    dashboard: '/dosen/dashboard',
    kelas: '/dosen/kelas',
    pesertaKelas: (idKelas) => `/dosen/kelas/${idKelas}/peserta`,
    pertemuan: (idKelas) => `/dosen/kelas/${idKelas}/pertemuan`,
    pertemuanDetail: (idKelas, idPertemuan) => `/dosen/kelas/${idKelas}/pertemuan/${idPertemuan}`,
    absensi: (idKelas, idPertemuan) => `/dosen/kelas/${idKelas}/pertemuan/${idPertemuan}/absensi`,
    nilai: (idKelas) => `/dosen/kelas/${idKelas}/nilai`,
  },
};
