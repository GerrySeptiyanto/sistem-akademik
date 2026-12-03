import { BookOpen, Calendar, CheckSquare, FileCheck2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { StatCard } from '../../components/common/StatCard';
import { PageHeader } from '../../components/layout/PageHeader';
import { dosenService } from '../../services/dosenService';
import { parseApiError } from '../../utils/errorHandler';
import { formatTimeRange } from '../../utils/formatters';

export function DosenDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dosenService.getDashboard();
      setData(res);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat dashboard dosen.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState message="Memuat ringkasan kelas dosen..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const { dosen, activePeriode, stats, kelas } = data || {};

  return (
    <div>
      <PageHeader
        title={`Selamat Datang, ${dosen?.nama || 'Dosen'}`}
        description={`NIDN ${dosen?.nidn || '-'} · ${
          activePeriode
            ? `Periode ${activePeriode.tahun_ajaran} (${activePeriode.semester})`
            : 'Portal Dosen'
        }`}
        actions={
          <Link to="/dosen/absensi" className="btn btn-primary btn-sm">
            <CheckSquare size={15} /> Input Absensi
          </Link>
        }
      />

      <div className="grid-stats">
        <StatCard
          label="Kelas Diampu (Periode Aktif)"
          value={stats?.totalKelasDiampu ?? 0}
          icon={BookOpen}
        />
        <StatCard
          label="Total Mahasiswa Terdaftar"
          value={stats?.totalMahasiswa ?? 0}
          icon={Users}
        />
        <StatCard
          label="Pertemuan Tercatat"
          value={stats?.totalPertemuan ?? 0}
          icon={Calendar}
        />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Daftar Kelas yang Diampu</h2>
          <Link to="/dosen/kelas" style={{ fontSize: 13 }}>
            Kelola Semua Kelas
          </Link>
        </div>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kelas</th>
                <th>Mata Kuliah</th>
                <th>Jadwal & Ruang</th>
                <th>Peserta</th>
                <th>Aksi Cepat</th>
              </tr>
            </thead>
            <tbody>
              {!kelas || kelas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-muted">
                    Belum ada kelas yang diampu pada periode aktif.
                  </td>
                </tr>
              ) : (
                kelas.map((k) => (
                  <tr key={k.id_kelas}>
                    <td style={{ fontWeight: 600 }}>{k.nama_kelas}</td>
                    <td>
                      {k.nama_matakuliah} <span className="text-muted">({k.sks} SKS)</span>
                    </td>
                    <td>
                      {k.hari}, {formatTimeRange(k.jam_mulai, k.jam_selesai)} · {k.ruangan}
                    </td>
                    <td>
                      {k.jumlah_terisi}/{k.kuota}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link to={`/dosen/kelas/${k.id_kelas}/peserta`} className="btn btn-secondary btn-sm">
                          <Users size={13} /> Peserta
                        </Link>
                        <Link to={`/dosen/kelas/${k.id_kelas}/absensi`} className="btn btn-secondary btn-sm">
                          <CheckSquare size={13} /> Absensi
                        </Link>
                        <Link to={`/dosen/kelas/${k.id_kelas}/nilai`} className="btn btn-secondary btn-sm">
                          <FileCheck2 size={13} /> Nilai
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
