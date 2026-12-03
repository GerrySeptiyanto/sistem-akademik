import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';
import { formatTimeRange } from '../../utils/formatters';

export function KelasTersediaPage() {
  const [data, setData] = useState({ items: [], activePeriode: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getKelasTersedia();
      setData(res || { items: [] });
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat daftar kelas tersedia.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    { key: 'nama_kelas', label: 'Kelas', render: (r) => <strong>{r.nama_kelas}</strong> },
    {
      key: 'nama_matakuliah',
      label: 'Mata Kuliah',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{r.nama_matakuliah}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>
            {r.kode_matakuliah} · {r.sks} SKS · {r.nama_prodi}
          </div>
        </div>
      ),
    },
    { key: 'nama_dosen', label: 'Dosen Pengampu' },
    {
      key: 'jadwal',
      label: 'Jadwal & Ruangan',
      render: (r) => `${r.hari}, ${formatTimeRange(r.jam_mulai, r.jam_selesai)} (${r.ruangan})`,
    },
    {
      key: 'kuota',
      label: 'Sisa Kuota',
      render: (r) => {
        const sisa = Math.max(0, Number(r.kuota) - Number(r.jumlah_terisi));
        return (
          <StatusBadge variant={sisa > 0 ? 'info' : 'danger'}>
            {sisa} dari {r.kuota} kursi
          </StatusBadge>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => {
        if (r.sudah_diambil) return <StatusBadge variant="success">Sudah Diambil</StatusBadge>;
        if (r.penuh) return <StatusBadge variant="danger">Kuota Penuh</StatusBadge>;
        if (r.bentrok_dengan) {
          return <StatusBadge variant="warning">Bentrok ({r.bentrok_dengan})</StatusBadge>;
        }
        return <StatusBadge variant="neutral">Tersedia</StatusBadge>;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Daftar Kelas Tersedia"
        description={
          data.activePeriode
            ? `Daftar kelas yang dibuka pada periode ${data.activePeriode.tahun_ajaran} (${data.activePeriode.semester}).`
            : 'Daftar kelas yang dibuka pada periode akademik aktif.'
        }
        actions={
          <Link to="/mahasiswa/krs/ambil" className="btn btn-primary btn-sm">
            Ke Halaman Ambil KRS
          </Link>
        }
      />

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={data.items || []}
        rowKey="id_kelas"
        loading={loading}
        searchPlaceholder="Cari mata kuliah, kode, dosen, atau hari..."
        searchKeys={['nama_kelas', 'nama_matakuliah', 'kode_matakuliah', 'nama_dosen', 'hari']}
      />
    </div>
  );
}
