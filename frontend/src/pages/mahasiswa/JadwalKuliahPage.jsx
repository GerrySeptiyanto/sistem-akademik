import { useCallback, useEffect, useState } from 'react';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/layout/PageHeader';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';
import { formatTimeRange } from '../../utils/formatters';

export function JadwalKuliahPage() {
  const [data, setData] = useState({ items: [], activePeriode: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getJadwal();
      setData(res || { items: [] });
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat jadwal kuliah.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    { key: 'hari', label: 'Hari', render: (r) => <strong>{r.hari}</strong> },
    {
      key: 'jam',
      label: 'Jam Kuliah',
      render: (r) => <span className="mono">{formatTimeRange(r.jam_mulai, r.jam_selesai)}</span>,
    },
    { key: 'ruangan', label: 'Ruangan' },
    {
      key: 'nama_matakuliah',
      label: 'Mata Kuliah',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{r.nama_matakuliah}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>
            {r.kode_matakuliah} · {r.sks} SKS
          </div>
        </div>
      ),
    },
    { key: 'nama_kelas', label: 'Kelas' },
    { key: 'nama_dosen', label: 'Dosen Pengampu' },
  ];

  return (
    <div>
      <PageHeader
        title="Jadwal Kuliah"
        description={
          data.activePeriode
            ? `Jadwal perkuliahan aktif Anda pada periode ${data.activePeriode.tahun_ajaran} (${data.activePeriode.semester}), diurutkan berdasarkan hari dan jam.`
            : 'Jadwal kelas aktif milik mahasiswa.'
        }
      />

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={data.items || []}
        rowKey="id_kelas"
        loading={loading}
        searchPlaceholder="Cari hari, mata kuliah, atau ruangan..."
        searchKeys={['hari', 'nama_matakuliah', 'kode_matakuliah', 'ruangan', 'nama_dosen']}
        emptyTitle="Jadwal Masih Kosong"
        emptyDescription="Belum ada kelas aktif di KRS Anda pada periode ini."
      />
    </div>
  );
}
