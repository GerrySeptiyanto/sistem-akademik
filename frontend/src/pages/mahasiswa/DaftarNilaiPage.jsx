import { Award, BookCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';
import { formatScore } from '../../utils/formatters';

export function DaftarNilaiPage() {
  const [data, setData] = useState({ items: [], ipk: 0, totalSksDinilai: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getNilai();
      setData(res || { items: [], ipk: 0, totalSksDinilai: 0 });
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat daftar nilai.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    { key: 'kode_matakuliah', label: 'Kode', render: (r) => <span className="mono">{r.kode_matakuliah}</span> },
    {
      key: 'nama_matakuliah',
      label: 'Mata Kuliah',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{r.nama_matakuliah}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>
            Kelas {r.nama_kelas} · {r.sks} SKS
          </div>
        </div>
      ),
    },
    { key: 'nilai_tugas', label: 'Tugas', render: (r) => (r.tersedia ? formatScore(r.nilai_tugas) : '-') },
    { key: 'nilai_uts', label: 'UTS', render: (r) => (r.tersedia ? formatScore(r.nilai_uts) : '-') },
    { key: 'nilai_uas', label: 'UAS', render: (r) => (r.tersedia ? formatScore(r.nilai_uas) : '-') },
    {
      key: 'nilai_akhir',
      label: 'Nilai Akhir',
      render: (r) => (r.tersedia ? <strong>{formatScore(r.nilai_akhir)}</strong> : '-'),
    },
    {
      key: 'nilai_huruf',
      label: 'Huruf / Mutu',
      render: (r) =>
        r.tersedia ? (
          <StatusBadge variant={r.bobot_mutu >= 3 ? 'success' : r.bobot_mutu >= 2 ? 'info' : 'warning'}>
            {r.nilai_huruf} ({formatScore(r.bobot_mutu)})
          </StatusBadge>
        ) : (
          <StatusBadge variant="neutral">Belum Tersedia</StatusBadge>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Daftar Nilai"
        description="Rincian nilai tugas, UTS, UAS, nilai akhir, nilai huruf, dan bobot mutu per mata kuliah (UC-M05)."
      />

      <div className="grid-stats">
        <StatCard
          label="Indeks Prestasi (Sementara)"
          value={formatScore(data.ipk)}
          helper="Dihitung dari mata kuliah yang sudah dinilai"
          icon={Award}
        />
        <StatCard
          label="Total SKS Sudah Dinilai"
          value={`${data.totalSksDinilai ?? 0} SKS`}
          helper="Dari kelas aktif yang diambil"
          icon={BookCheck}
        />
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={data.items || []}
        rowKey="id_krs_detail"
        loading={loading}
        searchPlaceholder="Cari mata kuliah..."
        searchKeys={['kode_matakuliah', 'nama_matakuliah', 'nama_kelas']}
        emptyTitle="Belum Ada Data Nilai"
        emptyDescription="Anda belum memiliki kelas aktif atau nilai belum diinput oleh dosen."
      />
    </div>
  );
}
