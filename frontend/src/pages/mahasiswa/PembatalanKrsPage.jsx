import { XCircle } from 'lucide-react';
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
import { formatDateTime, formatTimeRange } from '../../utils/formatters';

export function PembatalanKrsPage() {
  const toast = useToast();
  const [data, setData] = useState({
    items: [],
    krs: { total_sks: 0 },
    krsWindow: { open: false, reason: '' },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dropTarget, setDropTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getKrs();
      setData(res || { items: [], krs: { total_sks: 0 } });
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat daftar kelas pada KRS.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleConfirmDrop() {
    if (!dropTarget) return;
    setSubmitting(true);
    try {
      const res = await mahasiswaService.batalkanKelas(dropTarget.id_krs_detail);
      toast.success(res?.message || `Kelas ${dropTarget.nama_kelas} berhasil dibatalkan.`);
      setDropTarget(null);
      await loadData();
    } catch (err) {
      toast.error(parseApiError(err, 'Gagal membatalkan kelas.').message);
      setDropTarget(null);
    } finally {
      setSubmitting(false);
    }
  }

  const krsOpen = Boolean(data.krsWindow?.open);
  const activeItems = (data.items || []).filter((item) => item.status === 'aktif');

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
      key: 'jadwal',
      label: 'Jadwal',
      render: (r) => `${r.hari}, ${formatTimeRange(r.jam_mulai, r.jam_selesai)} (${r.ruangan})`,
    },
    {
      key: 'tanggal_ambil',
      label: 'Tanggal Ambil',
      render: (r) => formatDateTime(r.tanggal_ambil),
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (r) => (
        <button
          type="button"
          className="btn btn-outline-danger btn-sm"
          disabled={!krsOpen}
          onClick={() => setDropTarget(r)}
        >
          <XCircle size={14} /> Drop Kelas
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Pembatalan Kelas (Drop)"
        description="Batalkan kelas yang sudah diambil selama masa pengisian KRS masih dibuka (UC-M02, BR-06)."
        actions={
          <Link to="/mahasiswa/krs" className="btn btn-secondary btn-sm">
            Kembali ke KRS Saya
          </Link>
        }
      />

      <div className={`alert ${krsOpen ? 'alert-info' : 'alert-warning'}`}>
        <div>
          <strong>Status KRS:</strong> {data.krsWindow?.reason || 'Memeriksa jadwal KRS...'} · Total
          SKS aktif saat ini: <strong>{data.krs?.total_sks ?? 0} SKS</strong>
        </div>
        <StatusBadge variant={krsOpen ? 'success' : 'warning'}>
          {krsOpen ? 'Drop Diizinkan' : 'Drop Ditutup'}
        </StatusBadge>
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={activeItems}
        rowKey="id_krs_detail"
        loading={loading}
        searchPlaceholder="Cari kelas aktif di KRS..."
        searchKeys={['nama_kelas', 'nama_matakuliah', 'kode_matakuliah']}
        emptyTitle="Tidak ada kelas aktif"
        emptyDescription="Belum ada kelas aktif yang dapat dibatalkan pada KRS periode ini."
      />

      <ConfirmDialog
        open={Boolean(dropTarget)}
        title="Konfirmasi Pembatalan Kelas"
        message={`Apakah Anda yakin ingin membatalkan kelas "${dropTarget?.nama_kelas}" (${dropTarget?.nama_matakuliah})? Status akan berubah menjadi batal dan total SKS Anda akan dikurangi.`}
        confirmLabel="Ya, Batalkan Kelas"
        confirmVariant="danger"
        loading={submitting}
        onConfirm={handleConfirmDrop}
        onClose={() => setDropTarget(null)}
      />
    </div>
  );
}
