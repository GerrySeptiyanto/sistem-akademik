import { PlusCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { useToast } from '../../hooks/useToast';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';
import { formatTimeRange } from '../../utils/formatters';

export function AmbilKrsPage() {
  const toast = useToast();
  const [data, setData] = useState({
    items: [],
    activePeriode: null,
    krsWindow: { open: false, reason: '' },
    totalSks: 0,
    maxSks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClass, setSelectedClass] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getKelasTersedia();
      setData(res || { items: [] });
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat kelas untuk pengambilan KRS.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleConfirmAmbil() {
    if (!selectedClass) return;
    setSubmitting(true);
    try {
      const res = await mahasiswaService.ambilKelas(selectedClass.id_kelas);
      toast.success(res?.message || `Kelas ${selectedClass.nama_kelas} berhasil diambil.`);
      setSelectedClass(null);
      await loadData();
    } catch (err) {
      toast.error(parseApiError(err, 'Gagal mengambil kelas.').message);
      setSelectedClass(null);
    } finally {
      setSubmitting(false);
    }
  }

  const krsOpen = Boolean(data.krsWindow?.open);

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
    { key: 'nama_dosen', label: 'Dosen' },
    {
      key: 'jadwal',
      label: 'Jadwal & Ruang',
      render: (r) => `${r.hari}, ${formatTimeRange(r.jam_mulai, r.jam_selesai)} · ${r.ruangan}`,
    },
    {
      key: 'kuota',
      label: 'Terisi / Kuota',
      render: (r) => `${r.jumlah_terisi} / ${r.kuota}`,
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (r) => {
        if (r.sudah_diambil) return <StatusBadge variant="success">Sudah Diambil</StatusBadge>;
        if (r.matakuliah_sudah_diambil) {
          return <StatusBadge variant="neutral">MK Sudah Diambil</StatusBadge>;
        }
        const overSks = Number(data.totalSks) + Number(r.sks) > Number(data.maxSks);
        const disabled = !krsOpen || r.penuh || Boolean(r.bentrok_dengan) || overSks;

        let buttonLabel = 'Ambil';
        if (r.penuh) buttonLabel = 'Penuh';
        else if (r.bentrok_dengan) buttonLabel = `Bentrok (${r.bentrok_dengan})`;
        else if (overSks) buttonLabel = 'SKS Melebihi Batas';

        return (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={disabled}
            onClick={() => setSelectedClass(r)}
          >
            <PlusCircle size={14} /> {buttonLabel}
          </button>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Pengambilan Kelas (KRS)"
        description="Pilih kelas pada periode aktif. Sistem memvalidasi kuota, batas SKS, bentrok jadwal, dan duplikasi mata kuliah (UC-M01, INC-01)."
        actions={
          <Link to="/mahasiswa/krs" className="btn btn-secondary btn-sm">
            Lihat KRS Saya ({data.totalSks ?? 0}/{data.maxSks ?? 0} SKS)
          </Link>
        }
      />

      <div className={`alert ${krsOpen ? 'alert-info' : 'alert-warning'}`}>
        <div>
          <strong>Total SKS Saat Ini:</strong> {data.totalSks ?? 0} dari maksimal{' '}
          {data.maxSks ?? 0} SKS. &nbsp;|&nbsp; <strong>Status KRS:</strong>{' '}
          {data.krsWindow?.reason || 'Memeriksa jadwal KRS...'}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={data.items || []}
        rowKey="id_kelas"
        loading={loading}
        searchPlaceholder="Cari mata kuliah, kelas, atau dosen..."
        searchKeys={['nama_kelas', 'nama_matakuliah', 'kode_matakuliah', 'nama_dosen']}
      />

      <ConfirmDialog
        open={Boolean(selectedClass)}
        title="Konfirmasi Ambil Kelas"
        message={`Ambil kelas ${selectedClass?.nama_kelas} (${selectedClass?.nama_matakuliah} — ${selectedClass?.sks} SKS) pada ${selectedClass?.hari} ${formatTimeRange(selectedClass?.jam_mulai, selectedClass?.jam_selesai)}?`}
        confirmLabel="Ya, Ambil Kelas"
        confirmVariant="primary"
        loading={submitting}
        onConfirm={handleConfirmAmbil}
        onClose={() => setSelectedClass(null)}
      />
    </div>
  );
}
