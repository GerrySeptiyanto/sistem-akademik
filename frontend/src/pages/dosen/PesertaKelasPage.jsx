import { useCallback, useEffect, useState } from 'react';
import { DataTable } from '../../components/common/DataTable';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { PageHeader } from '../../components/layout/PageHeader';
import { useDosenClassSelection } from '../../hooks/useDosenClassSelection';
import { dosenService } from '../../services/dosenService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDateTime, formatTimeRange } from '../../utils/formatters';

export function PesertaKelasPage() {
  const { classes, selectedClassId, setSelectedClassId, loadingClasses, classesError, reloadClasses } =
    useDosenClassSelection();

  const [detail, setDetail] = useState({ kelas: null, peserta: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPeserta = useCallback(async (idKelas) => {
    if (!idKelas) return;
    setLoading(true);
    setError('');
    try {
      const res = await dosenService.getPesertaKelas(idKelas);
      setDetail(res || { kelas: null, peserta: [] });
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat daftar peserta kelas.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedClassId) loadPeserta(selectedClassId);
  }, [selectedClassId, loadPeserta]);

  const columns = [
    { key: 'nim', label: 'NIM', render: (r) => <span className="mono">{r.nim}</span> },
    { key: 'nama', label: 'Nama Mahasiswa', render: (r) => <strong>{r.nama}</strong> },
    { key: 'nama_prodi', label: 'Program Studi' },
    { key: 'tanggal_ambil', label: 'Tanggal Ambil KRS', render: (r) => formatDateTime(r.tanggal_ambil) },
  ];

  return (
    <div>
      <PageHeader
        title="Daftar Mahasiswa Setiap Kelas"
        description="Mahasiswa aktif yang terdaftar dan tidak berstatus batal pada kelas yang Anda ampu (UC-D02, BR-08)."
      />

      {classesError && <ErrorState message={classesError} onRetry={reloadClasses} />}

      {loadingClasses ? (
        <LoadingState message="Memuat daftar kelas..." />
      ) : classes.length === 0 ? (
        <div className="card">
          <EmptyState title="Belum Ada Kelas Diampu" description="Anda belum ditugaskan mengampu kelas." />
        </div>
      ) : (
        <>
          <div className="card mb-16">
            <div className="card-body flex-between">
              <div style={{ minWidth: 260, flex: 1 }}>
                <label htmlFor="select-kelas-peserta" className="form-label">
                  Pilih Kelas
                </label>
                <select
                  id="select-kelas-peserta"
                  className="form-control"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  {classes.map((c) => (
                    <option key={c.id_kelas} value={String(c.id_kelas)}>
                      {c.nama_kelas} — {c.nama_matakuliah} ({c.hari}{' '}
                      {formatTimeRange(c.jam_mulai, c.jam_selesai)})
                    </option>
                  ))}
                </select>
              </div>
              {detail.kelas && (
                <div className="text-secondary" style={{ fontSize: 13 }}>
                  Ruang <strong>{detail.kelas.ruangan}</strong> · Total Peserta Aktif:{' '}
                  <strong>{detail.peserta.length}</strong> / {detail.kelas.kuota}
                </div>
              )}
            </div>
          </div>

          {error && <ErrorState message={error} onRetry={() => loadPeserta(selectedClassId)} />}

          <DataTable
            columns={columns}
            data={detail.peserta || []}
            rowKey="id_krs_detail"
            loading={loading}
            searchPlaceholder="Cari NIM atau nama mahasiswa..."
            searchKeys={['nim', 'nama', 'nama_prodi']}
            emptyTitle="Belum Ada Peserta"
            emptyDescription="Belum ada mahasiswa aktif yang mengambil kelas ini."
          />
        </>
      )}
    </div>
  );
}
