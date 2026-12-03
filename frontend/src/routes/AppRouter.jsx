import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { DEFAULT_ROUTE_BY_ROLE, ROLES } from '../config/navigation';
import { useAuth } from '../hooks/useAuth';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { DosenManagementPage } from '../pages/admin/DosenManagementPage';
import { FakultasManagementPage } from '../pages/admin/FakultasManagementPage';
import { JadwalKrsManagementPage } from '../pages/admin/JadwalKrsManagementPage';
import { KelasManagementPage } from '../pages/admin/KelasManagementPage';
import { MahasiswaManagementPage } from '../pages/admin/MahasiswaManagementPage';
import { MataKuliahManagementPage } from '../pages/admin/MataKuliahManagementPage';
import { PeriodeManagementPage } from '../pages/admin/PeriodeManagementPage';
import { ProdiManagementPage } from '../pages/admin/ProdiManagementPage';
import { SkalaNilaiManagementPage } from '../pages/admin/SkalaNilaiManagementPage';
import { UserManagementPage } from '../pages/admin/UserManagementPage';
import { ForbiddenPage } from '../pages/common/ForbiddenPage';
import { LoginPage } from '../pages/common/LoginPage';
import { NotFoundPage } from '../pages/common/NotFoundPage';
import { DosenDashboardPage } from '../pages/dosen/DosenDashboardPage';
import { InputAbsensiPage } from '../pages/dosen/InputAbsensiPage';
import { InputNilaiPage } from '../pages/dosen/InputNilaiPage';
import { KelasDiampuPage } from '../pages/dosen/KelasDiampuPage';
import { PertemuanKelasPage } from '../pages/dosen/PertemuanKelasPage';
import { PesertaKelasPage } from '../pages/dosen/PesertaKelasPage';
import { AmbilKrsPage } from '../pages/mahasiswa/AmbilKrsPage';
import { DaftarNilaiPage } from '../pages/mahasiswa/DaftarNilaiPage';
import { JadwalKuliahPage } from '../pages/mahasiswa/JadwalKuliahPage';
import { KelasTersediaPage } from '../pages/mahasiswa/KelasTersediaPage';
import { KrsSayaPage } from '../pages/mahasiswa/KrsSayaPage';
import { MahasiswaDashboardPage } from '../pages/mahasiswa/MahasiswaDashboardPage';
import { MahasiswaProfilPage } from '../pages/mahasiswa/MahasiswaProfilPage';
import { PembatalanKrsPage } from '../pages/mahasiswa/PembatalanKrsPage';
import { RekapAbsensiPage } from '../pages/mahasiswa/RekapAbsensiPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';

function RootRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={DEFAULT_ROUTE_BY_ROLE[user.role] || '/login'} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/akses-ditolak" element={<ForbiddenPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {/* Rute Admin */}
          <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<UserManagementPage />} />
            <Route path="/admin/fakultas" element={<FakultasManagementPage />} />
            <Route path="/admin/prodi" element={<ProdiManagementPage />} />
            <Route path="/admin/mahasiswa" element={<MahasiswaManagementPage />} />
            <Route path="/admin/dosen" element={<DosenManagementPage />} />
            <Route path="/admin/mata-kuliah" element={<MataKuliahManagementPage />} />
            <Route path="/admin/periode" element={<PeriodeManagementPage />} />
            <Route path="/admin/kelas" element={<KelasManagementPage />} />
            <Route path="/admin/jadwal-krs" element={<JadwalKrsManagementPage />} />
            <Route path="/admin/skala-nilai" element={<SkalaNilaiManagementPage />} />
          </Route>

          {/* Rute Mahasiswa */}
          <Route element={<RoleRoute allowedRoles={[ROLES.MAHASISWA]} />}>
            <Route path="/mahasiswa/dashboard" element={<MahasiswaDashboardPage />} />
            <Route path="/mahasiswa/profil" element={<MahasiswaProfilPage />} />
            <Route path="/mahasiswa/kelas-tersedia" element={<KelasTersediaPage />} />
            <Route path="/mahasiswa/krs" element={<KrsSayaPage />} />
            <Route path="/mahasiswa/krs/ambil" element={<AmbilKrsPage />} />
            <Route path="/mahasiswa/krs/batal" element={<PembatalanKrsPage />} />
            <Route path="/mahasiswa/jadwal" element={<JadwalKuliahPage />} />
            <Route path="/mahasiswa/nilai" element={<DaftarNilaiPage />} />
            <Route path="/mahasiswa/absensi" element={<RekapAbsensiPage />} />
          </Route>

          {/* Rute Dosen */}
          <Route element={<RoleRoute allowedRoles={[ROLES.DOSEN]} />}>
            <Route path="/dosen/dashboard" element={<DosenDashboardPage />} />
            <Route path="/dosen/kelas" element={<KelasDiampuPage />} />
            <Route path="/dosen/kelas/peserta" element={<PesertaKelasPage />} />
            <Route path="/dosen/kelas/:idKelas/peserta" element={<PesertaKelasPage />} />
            <Route path="/dosen/pertemuan" element={<PertemuanKelasPage />} />
            <Route path="/dosen/kelas/:idKelas/pertemuan" element={<PertemuanKelasPage />} />
            <Route path="/dosen/absensi" element={<InputAbsensiPage />} />
            <Route path="/dosen/kelas/:idKelas/absensi" element={<InputAbsensiPage />} />
            <Route path="/dosen/nilai" element={<InputNilaiPage />} />
            <Route path="/dosen/kelas/:idKelas/nilai" element={<InputNilaiPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
