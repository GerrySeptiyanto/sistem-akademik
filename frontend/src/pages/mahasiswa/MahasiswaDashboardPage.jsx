import { BookOpen, Calendar, ClipboardList, PlusCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';
import { formatTimeRange } from '../../utils/formatters';

export function MahasiswaDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getDashboard();
      setData(res);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat dashboard mahasiswa.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState message="Memuat ringkasan akademik mahasiswa..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const { mahasiswa, activePeriode, krsWindow, totalSks, maxSks, jumlahKelasAktif, jadwalTerdekat } =
    data || {};

  return (
    <div>
      <PageHeader
        title={`Selamat Datang, ${mahasiswa?.nama || 'Mahasiswa'}`}
        description={`NIM ${mahasiswa?.nim || '-'} · Program Studi ${mahasiswa?.nama_prodi || '-'}`}
        actions={
          <Link to="/mahasiswa/krs/ambil" className="btn btn-primary btn-sm">
            <PlusCircle size={15} /> Pengambilan Kelas (KRS)
          </Link>
        }
      />

      {krsWindow && (
        <div className={`alert ${krsWindow.open ? 'alert-info' : 'alert-warning'}`}>
          <div>
            <strong>Status Pengisian KRS:</strong> {krsWindow.reason}
          </div>
          <StatusBadge variant={krsWindow.open ? 'success' : 'warning'}>
            {krsWindow.open ? 'KRS Dibuka' : 'KRS Ditutup'}
          </StatusBadge>
        </div>
      )}

      <div className="grid-stats">
        <StatCard
          label="Periode Aktif"
          value={activePeriode ? activePeriode.tahun_ajaran : '-'}
          helper={activePeriode ? `Semester ${activePeriode.semester}` : 'Tidak ada periode aktif'}
          icon={Calendar}
        />
        <StatCard
          label="Total SKS Diambil"
          value={`${totalSks ?? 0} / ${maxSks ?? 0}`}
          helper="Batas maksimal SKS periode ini"
          icon={ClipboardList}
        />
        <StatCard
          label="Kelas Aktif Diambil"
          value={jumlahKelasAktif ?? 0}
          helper="Kelas terdaftar pada KRS"
          icon={BookOpen}
        />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Jadwal Kuliah Aktif Anda</h2>
          <Link to="/mahasiswa/jadwal" style={{ fontSize: 13 }}>
            Lihat Jadwal Lengkap
          </Link>
        </div>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hari</th>
                <th>Waktu</th>
                <th>Mata Kuliah</th>
                <th>Kelas</th>
                <th>Ruangan</th>
                <th>Dosen</th>
              </tr>
            </thead>
            <tbody>
              {!jadwalTerdekat || jadwalTerdekat.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted">
                    Belum ada kelas aktif yang diambil pada periode ini.
                  </td>
                </tr>
              ) : (
                jadwalTerdekat.map((cls) => (
                  <tr key={cls.id_kelas}>
                    <td style={{ fontWeight: 600 }}>{cls.hari}</td>
                    <td>{formatTimeRange(cls.jam_mulai, cls.jam_selesai)}</td>
                    <td>
                      {cls.nama_matakuliah}{' '}
                      <span className="text-muted">({cls.sks} SKS)</span>
                    </td>
                    <td>{cls.nama_kelas}</td>
                    <td>{cls.ruangan}</td>
                    <td>{cls.nama_dosen}</td>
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
