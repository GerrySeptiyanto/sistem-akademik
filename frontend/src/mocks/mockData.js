/**
 * [MOCK DATA SEMENTARA]
 * Data ini hanya digunakan ketika VITE_USE_MOCK_API=true sebelum REST API
 * dari tim backend selesai dan didokumentasikan.
 * Struktur entitas dan atribut mengikuti SRS Sistem Akademik (Bagian 4.2).
 */
export function createInitialMockDatabase() {
  const now = new Date();
  const krsOpenDate = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const krsCloseDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  return {
    users: [
      { id_user: 1, username: 'admin', password: 'password123', role: 'admin' },
      { id_user: 2, username: '672024045', password: 'password123', role: 'mahasiswa' },
      { id_user: 3, username: '672024037', password: 'password123', role: 'mahasiswa' },
      { id_user: 4, username: '672024054', password: 'password123', role: 'mahasiswa' },
      { id_user: 5, username: '0612058901', password: 'password123', role: 'dosen' },
      { id_user: 6, username: '0618089102', password: 'password123', role: 'dosen' },
    ],

    fakultas: [
      { id: 1, kode_fakultas: 'FTI', nama_fakultas: 'Fakultas Teknologi Informasi' },
      { id: 2, kode_fakultas: 'FEB', nama_fakultas: 'Fakultas Ekonomika dan Bisnis' },
    ],

    prodi: [
      { id_prodi: 1, fakultas_id: 1, kode_prodi: 'TI', nama_prodi: 'Teknik Informatika' },
      { id_prodi: 2, fakultas_id: 1, kode_prodi: 'SI', nama_prodi: 'Sistem Informasi' },
      { id_prodi: 3, fakultas_id: 1, kode_prodi: 'DKV', nama_prodi: 'Desain Komunikasi Visual' },
    ],

    mahasiswa: [
      { id_mahasiswa: 1, id_user: 2, id_prodi: 1, nim: '672024045', nama: 'Gerry Septiyanto' },
      { id_mahasiswa: 2, id_user: 3, id_prodi: 1, nim: '672024037', nama: 'Sam Adriano Pane' },
      { id_mahasiswa: 3, id_user: 4, id_prodi: 2, nim: '672024054', nama: 'Anindita Aulya Khaerani' },
    ],

    dosen: [
      { id_dosen: 1, id_user: 5, nidn: '0612058901', nama: 'Dr. Budi Santoso, M.Kom.' },
      { id_dosen: 2, id_user: 6, nidn: '0618089102', nama: 'Rina Wijaya, M.T.' },
    ],

    matakuliah: [
      {
        id_matakuliah: 1,
        id_prodi: 1,
        kode_matakuliah: 'TI101',
        nama_matakuliah: 'Pemrograman Berorientasi Platform',
        sks: 3,
        semester_standar: 4,
      },
      {
        id_matakuliah: 2,
        id_prodi: 1,
        kode_matakuliah: 'TI102',
        nama_matakuliah: 'Basis Data Lanjut',
        sks: 3,
        semester_standar: 4,
      },
      {
        id_matakuliah: 3,
        id_prodi: 1,
        kode_matakuliah: 'TI103',
        nama_matakuliah: 'Rekayasa Perangkat Lunak',
        sks: 3,
        semester_standar: 4,
      },
      {
        id_matakuliah: 4,
        id_prodi: 1,
        kode_matakuliah: 'TI104',
        nama_matakuliah: 'Jaringan Komputer',
        sks: 3,
        semester_standar: 4,
      },
      {
        id_matakuliah: 5,
        id_prodi: 2,
        kode_matakuliah: 'SI201',
        nama_matakuliah: 'Analisis & Perancangan Sistem',
        sks: 3,
        semester_standar: 4,
      },
    ],

    periode: [
      {
        id_periode: 1,
        tahun_ajaran: '2025/2026',
        semester: 'Genap',
        status_aktif: false,
        max_sks: 24,
        krs_buka: '2026-01-10T08:00',
        krs_tutup: '2026-01-24T23:59',
      },
      {
        id_periode: 2,
        tahun_ajaran: '2026/2027',
        semester: 'Ganjil',
        status_aktif: true,
        max_sks: 24,
        krs_buka: krsOpenDate.toISOString().slice(0, 16),
        krs_tutup: krsCloseDate.toISOString().slice(0, 16),
      },
    ],

    kelas: [
      {
        id_kelas: 1,
        id_matakuliah: 1,
        id_dosen: 1,
        id_periode: 2,
        nama_kelas: 'PBP-A',
        hari: 'Senin',
        jam_mulai: '08:00',
        jam_selesai: '10:30',
        ruangan: 'FTI-301',
        kuota: 35,
        jumlah_terisi: 2,
      },
      {
        id_kelas: 2,
        id_matakuliah: 1,
        id_dosen: 2,
        id_periode: 2,
        nama_kelas: 'PBP-B',
        hari: 'Rabu',
        jam_mulai: '13:00',
        jam_selesai: '15:30',
        ruangan: 'FTI-302',
        kuota: 35,
        jumlah_terisi: 0,
      },
      {
        id_kelas: 3,
        id_matakuliah: 2,
        id_dosen: 1,
        id_periode: 2,
        nama_kelas: 'BDL-A',
        hari: 'Selasa',
        jam_mulai: '09:00',
        jam_selesai: '11:30',
        ruangan: 'FTI-204',
        kuota: 30,
        jumlah_terisi: 1,
      },
      {
        id_kelas: 4,
        id_matakuliah: 3,
        id_dosen: 2,
        id_periode: 2,
        nama_kelas: 'RPL-A',
        hari: 'Kamis',
        jam_mulai: '10:00',
        jam_selesai: '12:30',
        ruangan: 'FTI-401',
        kuota: 30,
        jumlah_terisi: 1,
      },
      {
        id_kelas: 5,
        id_matakuliah: 4,
        id_dosen: 1,
        id_periode: 2,
        nama_kelas: 'JARKOM-A',
        hari: 'Senin',
        jam_mulai: '09:00',
        jam_selesai: '11:30',
        ruangan: 'LAB-NET-1',
        kuota: 25,
        jumlah_terisi: 0,
      },
      {
        id_kelas: 6,
        id_matakuliah: 5,
        id_dosen: 2,
        id_periode: 2,
        nama_kelas: 'APS-A',
        hari: 'Jumat',
        jam_mulai: '08:00',
        jam_selesai: '10:30',
        ruangan: 'FTI-205',
        kuota: 1,
        jumlah_terisi: 1,
      },
    ],

    krs: [
      { id_krs: 1, id_mahasiswa: 1, id_periode: 2, total_sks: 6 },
      { id_krs: 2, id_mahasiswa: 2, id_periode: 2, total_sks: 6 },
      { id_krs: 3, id_mahasiswa: 3, id_periode: 2, total_sks: 3 },
    ],

    krsDetail: [
      {
        id_krs_detail: 1,
        id_krs: 1,
        id_kelas: 1,
        id_matakuliah: 1,
        tanggal_ambil: '2026-12-01T09:15:00',
        status: 'aktif',
        tanggal_batal: null,
      },
      {
        id_krs_detail: 2,
        id_krs: 1,
        id_kelas: 3,
        id_matakuliah: 2,
        tanggal_ambil: '2026-12-01T09:18:00',
        status: 'aktif',
        tanggal_batal: null,
      },
      {
        id_krs_detail: 3,
        id_krs: 2,
        id_kelas: 1,
        id_matakuliah: 1,
        tanggal_ambil: '2026-12-01T10:00:00',
        status: 'aktif',
        tanggal_batal: null,
      },
      {
        id_krs_detail: 4,
        id_krs: 2,
        id_kelas: 4,
        id_matakuliah: 3,
        tanggal_ambil: '2026-12-01T10:05:00',
        status: 'aktif',
        tanggal_batal: null,
      },
      {
        id_krs_detail: 5,
        id_krs: 3,
        id_kelas: 6,
        id_matakuliah: 5,
        tanggal_ambil: '2026-12-01T11:00:00',
        status: 'aktif',
        tanggal_batal: null,
      },
    ],

    pertemuan: [
      { id_pertemuan: 1, id_kelas: 1, pertemuan_ke: 1, tanggal: '2026-11-16' },
      { id_pertemuan: 2, id_kelas: 1, pertemuan_ke: 2, tanggal: '2026-11-23' },
      { id_pertemuan: 3, id_kelas: 3, pertemuan_ke: 1, tanggal: '2026-11-17' },
    ],

    absensi: [
      { id_absensi: 1, id_krs_detail: 1, id_pertemuan: 1, status: 'hadir' },
      { id_absensi: 2, id_krs_detail: 3, id_pertemuan: 1, status: 'hadir' },
      { id_absensi: 3, id_krs_detail: 1, id_pertemuan: 2, status: 'hadir' },
      { id_absensi: 4, id_krs_detail: 3, id_pertemuan: 2, status: 'izin' },
      { id_absensi: 5, id_krs_detail: 2, id_pertemuan: 3, status: 'hadir' },
    ],

    nilai: [
      {
        id_nilai: 1,
        id_krs_detail: 1,
        nilai_tugas: 88,
        nilai_uts: 84,
        nilai_uas: 86,
        nilai_akhir: 86.0,
        nilai_huruf: 'A',
        bobot_mutu: 4.0,
      },
    ],

    skalaNilai: [
      { id_skala: 1, nilai_min: 85, nilai_max: 100, nilai_huruf: 'A', bobot_mutu: 4.0 },
      { id_skala: 2, nilai_min: 80, nilai_max: 84.99, nilai_huruf: 'AB', bobot_mutu: 3.5 },
      { id_skala: 3, nilai_min: 70, nilai_max: 79.99, nilai_huruf: 'B', bobot_mutu: 3.0 },
      { id_skala: 4, nilai_min: 65, nilai_max: 69.99, nilai_huruf: 'BC', bobot_mutu: 2.5 },
      { id_skala: 5, nilai_min: 55, nilai_max: 64.99, nilai_huruf: 'C', bobot_mutu: 2.0 },
      { id_skala: 6, nilai_min: 40, nilai_max: 54.99, nilai_huruf: 'D', bobot_mutu: 1.0 },
      { id_skala: 7, nilai_min: 0, nilai_max: 39.99, nilai_huruf: 'E', bobot_mutu: 0.0 },
    ],
  };
}
