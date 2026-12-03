import { PlusCircle, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDateTime, formatTimeRange } from '../../utils/formatters';

export function KrsSayaPage() {
  const [data, setData] = useState({ items: [], krs: { total_sks: 0 }, activePeriode: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getKrs();
      setData(res || { items: [], krs: { total_sks: 0 } });
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat Kartu Rencana Studi.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    { key: 'kode_matakuliah', label: 'Kode', render: (r) => <span className="mono">{r.kode_matakuliah}</span> },
    { key: 'nama_matakuliah', label: 'Mata Kuliah', render: (r) => <strong>{r.nama_matakuliah}</strong> },
    { key: 'nama_kelas', label: 'Kelas' },
    { key: 'sks', label: 'SKS' },
    {
      key: 'jadwal',
      label: 'Jadwal & Ruang',
      render: (r) => `${r.hari}, ${formatTimeRange(r.jam_mulai, r.jam_selesai)} (${r.ruangan})`,
    },
    { key: 'nama_dosen', label: 'Dosen' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <div>
          <StatusBadge variant={r.status === 'aktif' ? 'success' : 'danger'}>
            {r.status === 'aktif' ? 'Aktif' : 'Batal'}
          </StatusBadge>
          {r.status === 'batal' && r.tanggal_batal && (
            <div className="text-muted" style={{ fontSize: 11.5, marginTop: 2 }}>
              Batal: {formatDateTime(r.tanggal_batal)}
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Kartu Rencana Studi (KRS)"
        description={
          data.activePeriode
            ? `Daftar kelas pada KRS periode ${data.activePeriode.tahun_ajaran} (${data.activePeriode.semester}).`
            : 'Daftar kelas pada Kartu Rencana Studi periode aktif.'
        }
        actions={
          <>
            <Link to="/mahasiswa/krs/ambil" className="btn btn-primary btn-sm">
              <PlusCircle size={15} /> Ambil Kelas
            </Link>
            <Link to="/mahasiswa/krs/batal" className="btn btn-secondary btn-sm">
              <XCircle size={15} /> Batalkan Kelas
            </Link>
          </>
        }
      />

      <div className="alert alert-info">
        <div>
          <strong>Total SKS Aktif pada KRS:</strong> {data.krs?.total_sks ?? 0} SKS
          {data.activePeriode ? ` (Batas maksimal ${data.activePeriode.max_sks} SKS)` : ''}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={data.items || []}
        rowKey="id_krs_detail"
        loading={loading}
        searchPlaceholder="Cari mata kuliah atau kelas..."
        searchKeys={['kode_matakuliah', 'nama_matakuliah', 'nama_kelas', 'nama_dosen']}
        emptyTitle="KRS Masih Kosong"
        emptyDescription="Anda belum mengambil kelas pada periode ini."
      />
    </div>
  );
}
