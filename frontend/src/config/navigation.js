import {
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  PlusCircle,
  Scale,
  School,
  UserCheck,
  UserCircle2,
  Users,
  XCircle,
} from 'lucide-react';

export const ROLES = {
  ADMIN: 'admin',
  MAHASISWA: 'mahasiswa',
  DOSEN: 'dosen',
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.MAHASISWA]: 'Mahasiswa',
  [ROLES.DOSEN]: 'Dosen',
};

export const DEFAULT_ROUTE_BY_ROLE = {
  [ROLES.ADMIN]: '/admin/dashboard',
  [ROLES.MAHASISWA]: '/mahasiswa/dashboard',
  [ROLES.DOSEN]: '/dosen/dashboard',
};

export const NAVIGATION_BY_ROLE = {
  [ROLES.ADMIN]: [
    {
      section: 'Ringkasan',
      items: [
        { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      section: 'Pengguna & Civitas',
      items: [
        { label: 'Manajemen User', path: '/admin/users', icon: Users },
        { label: 'Fakultas', path: '/admin/fakultas', icon: Building2 },
        { label: 'Program Studi', path: '/admin/prodi', icon: School },
        { label: 'Mahasiswa', path: '/admin/mahasiswa', icon: GraduationCap },
        { label: 'Dosen', path: '/admin/dosen', icon: UserCheck },
      ],
    },
    {
      section: 'Akademik & Pengaturan',
      items: [
        { label: 'Mata Kuliah', path: '/admin/mata-kuliah', icon: BookOpen },
        { label: 'Periode Akademik', path: '/admin/periode', icon: Calendar },
        { label: 'Manajemen Kelas', path: '/admin/kelas', icon: ClipboardList },
        { label: 'Jadwal KRS', path: '/admin/jadwal-krs', icon: CalendarClock },
        { label: 'Skala Nilai', path: '/admin/skala-nilai', icon: Scale },
      ],
    },
  ],

  [ROLES.MAHASISWA]: [
    {
      section: 'Utama',
      items: [
        { label: 'Dashboard', path: '/mahasiswa/dashboard', icon: LayoutDashboard },
        { label: 'Profil Mahasiswa', path: '/mahasiswa/profil', icon: UserCircle2 },
      ],
    },
    {
      section: 'Kartu Rencana Studi',
      items: [
        { label: 'Kelas Tersedia', path: '/mahasiswa/kelas-tersedia', icon: BookOpen },
        { label: 'Pengambilan Kelas', path: '/mahasiswa/krs/ambil', icon: PlusCircle },
        { label: 'Pembatalan Kelas', path: '/mahasiswa/krs/batal', icon: XCircle },
        { label: 'KRS Saya', path: '/mahasiswa/krs', icon: ClipboardList },
      ],
    },
    {
      section: 'Perkuliahan',
      items: [
        { label: 'Jadwal Kuliah', path: '/mahasiswa/jadwal', icon: Calendar },
        { label: 'Daftar Nilai', path: '/mahasiswa/nilai', icon: FileCheck2 },
        { label: 'Rekap Absensi', path: '/mahasiswa/absensi', icon: ListChecks },
      ],
    },
  ],

  [ROLES.DOSEN]: [
    {
      section: 'Utama',
      items: [
        { label: 'Dashboard', path: '/dosen/dashboard', icon: LayoutDashboard },
        { label: 'Kelas Diampu', path: '/dosen/kelas', icon: BookOpen },
      ],
    },
    {
      section: 'Perkuliahan & Evaluasi',
      items: [
        { label: 'Peserta Kelas', path: '/dosen/kelas/peserta', icon: Users },
        { label: 'Pertemuan Kelas', path: '/dosen/pertemuan', icon: Calendar },
        { label: 'Input Absensi', path: '/dosen/absensi', icon: CheckSquare },
        { label: 'Input Nilai', path: '/dosen/nilai', icon: FileCheck2 },
      ],
    },
  ],
};
