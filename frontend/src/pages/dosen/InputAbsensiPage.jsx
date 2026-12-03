import { CheckCircle2, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { PageHeader } from '../../components/layout/PageHeader';
import { useDosenClassSelection } from '../../hooks/useDosenClassSelection';
import { useToast } from '../../hooks/useToast';
import { dosenService } from '../../services/dosenService';
import { parseApiError } from '../../utils/errorHandler';
import { STATUS_ABSENSI_OPTIONS, formatDate } from '../../utils/formatters';

export function InputAbsensiPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const queryPertemuan = searchParams.get('pertemuan') || '';

  const { classes, selectedClassId, setSelectedClassId, loadingClasses, classesError, reloadClasses } =
    useDosenClassSelection();

  const [meetings, setMeetings] = useState([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState(queryPertemuan);
  const [rows, setRows] = useState([]);
  const [loadingMeetings, setLoadingMeetings] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMeetings = useCallback(
    async (idKelas) => {
      if (!idKelas) return;
      setLoadingMeetings(true);
      setError('');
      try {
        const list = await dosenService.getPertemuan(idKelas);
        const safeList = Array.isArray(list) ? list : [];
        setMeetings(safeList);
        setSelectedMeetingId((prev) => {
          if (queryPertemuan && safeList.some((m) => String(m.id_pertemuan) === queryPertemuan)) {
            return queryPertemuan;
          }
          if (prev && safeList.some((m) => String(m.id_pertemuan) === String(prev))) {
            return prev;
          }
          return safeList[0] ? String(safeList[0].id_pertemuan) : '';
        });
      } catch (err) {
        setError(parseApiError(err, 'Gagal memuat daftar pertemuan.').message);
      } finally {
        setLoadingMeetings(false);
      }
    },
    [queryPertemuan],
  );

  useEffect(() => {
    if (selectedClassId) {
      setRows([]);
      loadMeetings(selectedClassId);
    }
  }, [selectedClassId, loadMeetings]);

  const loadAttendanceSheet = useCallback(async (idKelas, idPertemuan) => {
    if (!idKelas || !idPertemuan) {
      setRows([]);
      return;
    }
    setLoadingSheet(true);
    setError('');
    try {
      const res = await dosenService.getAbsensiPertemuan(idKelas, idPertemuan);
      setRows(res?.items || []);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat daftar kehadiran peserta.').message);
    } finally {
      setLoadingSheet(false);
    }
  }, []);

  useEffect(() => {
    if (selectedClassId && selectedMeetingId) {
      loadAttendanceSheet(selectedClassId, selectedMeetingId);
    }
  }, [selectedClassId, selectedMeetingId, loadAttendanceSheet]);

  function handleStatusChange(idKrsDetail, status) {
    setRows((prev) =>
      prev.map((row) => (row.id_krs_detail === idKrsDetail ? { ...row, status } : row)),
    );
  }

  function markAllPresent() {
    setRows((prev) => prev.map((row) => ({ ...row, status: 'hadir' })));
  }

  async function handleSave() {
    if (rows.some((r) => !r.status)) {
      toast.warning('Pastikan seluruh peserta terdaftar sudah memiliki status kehadiran.');
      return;
    }
    setSaving(true);
    try {
      const payload = rows.map((r) => ({
        id_krs_detail: r.id_krs_detail,
        status: r.status,
      }));
      const res = await dosenService.saveAbsensiPertemuan(
        selectedClassId,
        selectedMeetingId,
        payload,
      );
      toast.success(res?.message || 'Absensi pertemuan berhasil disimpan.');
    } catch (err) {
      toast.error(parseApiError(err, 'Gagal menyimpan absensi.').message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Input & Pengelolaan Absensi"
        description="Catat status kehadiran peserta aktif pada pertemuan kelas yang diampu (UC-D04, BR-08)."
        actions={
          selectedClassId && (
            <Link to={`/dosen/kelas/${selectedClassId}/pertemuan`} className="btn btn-secondary btn-sm">
              Kelola Pertemuan
            </Link>
          )
        }
      />

      {classesError && <ErrorState message={classesError} onRetry={reloadClasses} />}

      {loadingClasses ? (
        <LoadingState message="Memuat kelas..." />
      ) : classes.length === 0 ? (
        <div className="card">
          <EmptyState title="Belum Ada Kelas Diampu" description="Anda belum mengampu kelas apa pun." />
        </div>
      ) : (
        <>
          <div className="card mb-16">
            <div className="card-body grid-2">
              <div>
                <label htmlFor="select-kelas-absensi" className="form-label">
                  Pilih Kelas
                </label>
                <select
                  id="select-kelas-absensi"
                  className="form-control"
                  value={selectedClassId}
                  onChange={(e) => {
                    setSelectedClassId(e.target.value);
                    setSelectedMeetingId('');
                  }}
                >
                  {classes.map((c) => (
                    <option key={c.id_kelas} value={String(c.id_kelas)}>
                      {c.nama_kelas} — {c.nama_matakuliah}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="select-pertemuan-absensi" className="form-label">
                  Pilih Pertemuan
                </label>
                <select
                  id="select-pertemuan-absensi"
                  className="form-control"
                  value={selectedMeetingId}
                  onChange={(e) => setSelectedMeetingId(e.target.value)}
                  disabled={loadingMeetings || meetings.length === 0}
                >
                  {meetings.length === 0 ? (
                    <option value="">Belum ada pertemuan</option>
                  ) : (
                    meetings.map((m) => (
                      <option key={m.id_pertemuan} value={String(m.id_pertemuan)}>
                        Pertemuan ke-{m.pertemuan_ke} ({formatDate(m.tanggal)})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          </div>

          {error && (
            <ErrorState
              message={error}
              onRetry={() => loadAttendanceSheet(selectedClassId, selectedMeetingId)}
            />
          )}

          {loadingMeetings || loadingSheet ? (
            <div className="card">
              <LoadingState message="Memuat daftar kehadiran peserta..." />
            </div>
          ) : !selectedMeetingId ? (
            <div className="card">
              <EmptyState
                title="Belum Ada Pertemuan"
                description="Buat pertemuan kelas terlebih dahulu sebelum mengisi absensi."
                action={
                  <Link
                    to={`/dosen/kelas/${selectedClassId}/pertemuan`}
                    className="btn btn-primary btn-sm"
                  >
                    Buat Pertemuan
                  </Link>
                }
              />
            </div>
          ) : rows.length === 0 ? (
            <div className="card">
              <EmptyState
                title="Belum Ada Peserta Aktif"
                description="Tidak ada mahasiswa aktif yang terdaftar pada kelas ini."
              />
            </div>
          ) : (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Daftar Kehadiran Peserta ({rows.length} Mahasiswa)</h2>
                <div className="flex-row">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={markAllPresent}>
                    <CheckCircle2 size={14} /> Tandai Semua Hadir
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Absensi'}
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>NIM</th>
                      <th>Nama Mahasiswa</th>
                      <th>Status Kehadiran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, idx) => (
                      <tr key={row.id_krs_detail}>
                        <td>{idx + 1}</td>
                        <td className="mono">{row.nim}</td>
                        <td>
                          <strong>{row.nama}</strong>
                        </td>
                        <td style={{ minWidth: 200 }}>
                          <select
                            className="form-control"
                            value={row.status || ''}
                            onChange={(e) => handleStatusChange(row.id_krs_detail, e.target.value)}
                            aria-label={`Status kehadiran ${row.nama}`}
                          >
                            <option value="">-- Pilih Status --</option>
                            {STATUS_ABSENSI_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
