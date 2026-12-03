import {
  BookOpen,
  CalendarClock,
  ClipboardList,
  GraduationCap,
  School,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { adminService } from '../../services/adminService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDateTime, formatTimeRange } from '../../utils/formatters';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getDashboard();
      setData(res);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat dashboard admin.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState message="Memuat ringkasan sistem akademik..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const stats = data?.stats || {};
  const activePeriode = data?.activePeriode;
  const krsStatus = data?.krsStatus;
  const recentKelas = data?.recentKelas || [];

  return (
    <div>
      <PageHeader
        title="Dashboard Admin"
        description="Ringkasan data master, periode akademik aktif, dan status jadwal KRS."
        actions={
          <Link to="/admin/jadwal-krs" className="btn btn-primary btn-sm">
            <CalendarClock size={15} /> Atur Jadwal KRS
          </Link>
        }
      />

      <div className="grid-stats">
        <StatCard label="Total Akun User" value={stats.totalUsers ?? 0} icon={Users} />
        <StatCard label="Program Studi" value={stats.totalProdi ?? 0} icon={School} />
        <StatCard label="Mahasiswa" value={stats.totalMahasiswa ?? 0} icon={GraduationCap} />
        <StatCard label="Dosen" value={stats.totalDosen ?? 0} icon={UserCheck} />
        <StatCard label="Mata Kuliah" value={stats.totalMataKuliah ?? 0} icon={BookOpen} />
        <StatCard
          label="Kelas Periode Aktif"
          value={stats.totalKelasAktif ?? 0}
          icon={ClipboardList}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Periode Akademik & Jadwal KRS</h2>
            <StatusBadge variant={krsStatus?.open ? 'success' : 'warning'}>
              {krsStatus?.open ? 'KRS Dibuka' : 'KRS Ditutup'}
            </StatusBadge>
          </div>
          <div className="card-body">
            {activePeriode ? (
              <div className="info-grid">
                <div>
                  <div className="info-item-label">Tahun Ajaran & Semester</div>
                  <div className="info-item-value">
                    {activePeriode.tahun_ajaran} — {activePeriode.semester}
                  </div>
                </div>
                <div>
                  <div className="info-item-label">Batas Maksimal SKS</div>
                  <div className="info-item-value">{activePeriode.max_sks} SKS</div>
                </div>
                <div>
                  <div className="info-item-label">Waktu Buka KRS</div>
                  <div className="info-item-value">{formatDateTime(activePeriode.krs_buka)}</div>
                </div>
                <div>
                  <div className="info-item-label">Waktu Tutup KRS</div>
                  <div className="info-item-value">{formatDateTime(activePeriode.krs_tutup)}</div>
                </div>
              </div>
            ) : (
              <p className="text-muted" style={{ marginBottom: 0 }}>
                Belum ada periode akademik yang diaktifkan.
              </p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Kelas Dibuka (Periode Aktif)</h2>
            <Link to="/admin/kelas" style={{ fontSize: 13 }}>
              Lihat semua
            </Link>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Kelas</th>
                  <th>Mata Kuliah</th>
                  <th>Jadwal</th>
                  <th>Kuota</th>
                </tr>
              </thead>
              <tbody>
                {recentKelas.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center text-muted">
                      Belum ada kelas pada periode aktif.
                    </td>
                  </tr>
                ) : (
                  recentKelas.map((k) => (
                    <tr key={k.id_kelas}>
                      <td style={{ fontWeight: 600 }}>{k.nama_kelas}</td>
                      <td>{k.nama_matakuliah}</td>
                      <td>
                        {k.hari}, {formatTimeRange(k.jam_mulai, k.jam_selesai)}
                      </td>
                      <td>
                        {k.jumlah_terisi}/{k.kuota}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
