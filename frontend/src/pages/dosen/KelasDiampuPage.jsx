import { Calendar, CheckSquare, FileCheck2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { dosenService } from '../../services/dosenService';
import { parseApiError } from '../../utils/errorHandler';
import { formatTimeRange } from '../../utils/formatters';

export function KelasDiampuPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dosenService.getKelasDiampu();
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat kelas yang diampu.').message);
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
            {r.kode_matakuliah} · {r.sks} SKS
          </div>
        </div>
      ),
    },
    {
      key: 'periode',
      label: 'Periode',
      render: (r) => (
        <div>
          <div>
            {r.tahun_ajaran} ({r.semester})
          </div>
          {r.periode_aktif && <StatusBadge variant="success">Aktif</StatusBadge>}
        </div>
      ),
    },
    {
      key: 'jadwal',
      label: 'Jadwal & Ruang',
      render: (r) => `${r.hari}, ${formatTimeRange(r.jam_mulai, r.jam_selesai)} · ${r.ruangan}`,
    },
    {
      key: 'jumlah_terisi',
      label: 'Peserta',
      render: (r) => `${r.jumlah_terisi}/${r.kuota}`,
    },
    {
      key: 'actions',
      label: 'Pengelolaan',
      render: (r) => (
        <div className="table-actions">
          <Link to={`/dosen/kelas/${r.id_kelas}/peserta`} className="btn btn-secondary btn-sm">
            <Users size={13} /> Peserta
          </Link>
          <Link to={`/dosen/kelas/${r.id_kelas}/pertemuan`} className="btn btn-secondary btn-sm">
            <Calendar size={13} /> Pertemuan
          </Link>
          <Link to={`/dosen/kelas/${r.id_kelas}/absensi`} className="btn btn-secondary btn-sm">
            <CheckSquare size={13} /> Absensi
          </Link>
          <Link to={`/dosen/kelas/${r.id_kelas}/nilai`} className="btn btn-secondary btn-sm">
            <FileCheck2 size={13} /> Nilai
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Daftar Kelas yang Diampu"
        description="Daftar kelas perkuliahan yang menjadi tanggung jawab Anda (UC-D01)."
      />

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={items}
        rowKey="id_kelas"
        loading={loading}
        searchPlaceholder="Cari mata kuliah, kelas, atau ruangan..."
        searchKeys={['nama_kelas', 'nama_matakuliah', 'kode_matakuliah', 'ruangan', 'hari']}
      />
    </div>
  );
}
