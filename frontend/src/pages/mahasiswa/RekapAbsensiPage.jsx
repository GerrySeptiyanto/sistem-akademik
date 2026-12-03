import { Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { mahasiswaService } from '../../services/mahasiswaService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDate } from '../../utils/formatters';

const STATUS_BADGE = {
  hadir: { variant: 'success', label: 'Hadir' },
  izin: { variant: 'info', label: 'Izin' },
  sakit: { variant: 'warning', label: 'Sakit' },
  alfa: { variant: 'danger', label: 'Alfa' },
  belum_dicatat: { variant: 'neutral', label: 'Belum Dicatat' },
};

export function RekapAbsensiPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailClass, setDetailClass] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mahasiswaService.getAbsensi();
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat rekap absensi.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    {
      key: 'nama_matakuliah',
      label: 'Mata Kuliah',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{r.nama_matakuliah}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>
            {r.kode_matakuliah} · Kelas {r.nama_kelas}
          </div>
        </div>
      ),
    },
    { key: 'total_pertemuan', label: 'Pertemuan' },
    { key: 'hadir', label: 'Hadir' },
    { key: 'izin', label: 'Izin' },
    { key: 'sakit', label: 'Sakit' },
    { key: 'alfa', label: 'Alfa' },
    {
      key: 'persentase_hadir',
      label: 'Kehadiran',
      render: (r) => (
        <StatusBadge variant={r.persentase_hadir >= 75 ? 'success' : 'warning'}>
          {r.persentase_hadir ?? 0}%
        </StatusBadge>
      ),
    },
    {
      key: 'actions',
      label: 'Rincian',
      render: (r) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setDetailClass(r)}
        >
          <Eye size={14} /> Detail
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Rekap Absensi"
        description="Rekapitulasi status kehadiran mahasiswa pada setiap kelas yang diambil (UC-M06)."
      />

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={items}
        rowKey="id_krs_detail"
        loading={loading}
        searchPlaceholder="Cari mata kuliah atau kelas..."
        searchKeys={['kode_matakuliah', 'nama_matakuliah', 'nama_kelas']}
        emptyTitle="Belum Ada Rekap Absensi"
        emptyDescription="Data absensi belum tersedia atau Anda belum memiliki kelas aktif."
      />

      <Modal
        open={Boolean(detailClass)}
        title={`Rincian Pertemuan — ${detailClass?.nama_matakuliah} (${detailClass?.nama_kelas})`}
        onClose={() => setDetailClass(null)}
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setDetailClass(null)}>
            Tutup
          </button>
        }
      >
        {!detailClass?.rincian || detailClass.rincian.length === 0 ? (
          <p className="text-muted" style={{ marginBottom: 0 }}>
            Dosen belum mencatat pertemuan pada kelas ini.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pertemuan</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {detailClass.rincian.map((rec) => {
                  const badge = STATUS_BADGE[rec.status] || STATUS_BADGE.belum_dicatat;
                  return (
                    <tr key={rec.id_pertemuan}>
                      <td>Pertemuan ke-{rec.pertemuan_ke}</td>
                      <td>{formatDate(rec.tanggal)}</td>
                      <td>
                        <StatusBadge variant={badge.variant}>{badge.label}</StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
