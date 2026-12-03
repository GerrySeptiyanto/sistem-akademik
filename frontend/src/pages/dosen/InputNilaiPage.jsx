import { Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { useDosenClassSelection } from '../../hooks/useDosenClassSelection';
import { useToast } from '../../hooks/useToast';
import { dosenService } from '../../services/dosenService';
import { parseApiError } from '../../utils/errorHandler';
import {
  calculateFinalScore,
  convertScoreWithScale,
  formatScore,
} from '../../utils/formatters';

export function InputNilaiPage() {
  const toast = useToast();
  const { classes, selectedClassId, setSelectedClassId, loadingClasses, classesError, reloadClasses } =
    useDosenClassSelection();

  const [rows, setRows] = useState([]);
  const [skalaNilai, setSkalaNilai] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadNilai = useCallback(async (idKelas) => {
    if (!idKelas) return;
    setLoading(true);
    setError('');
    try {
      const res = await dosenService.getNilaiKelas(idKelas);
      setRows(res?.items || []);
      setSkalaNilai(res?.skalaNilai || []);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat data nilai kelas.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedClassId) loadNilai(selectedClassId);
  }, [selectedClassId, loadNilai]);

  function handleScoreChange(idKrsDetail, field, value) {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id_krs_detail !== idKrsDetail) return row;
        const updated = { ...row, [field]: value };
        const hasAll =
          updated.nilai_tugas !== '' && updated.nilai_uts !== '' && updated.nilai_uas !== '';
        if (hasAll) {
          const finalScore = calculateFinalScore(
            updated.nilai_tugas,
            updated.nilai_uts,
            updated.nilai_uas,
          );
          const converted = convertScoreWithScale(finalScore, skalaNilai);
          updated.nilai_akhir = finalScore;
          updated.nilai_huruf = converted.nilai_huruf;
          updated.bobot_mutu = converted.bobot_mutu;
        } else {
          updated.nilai_akhir = null;
          updated.nilai_huruf = null;
          updated.bobot_mutu = null;
        }
        return updated;
      }),
    );
  }

  async function handleSaveAll() {
    for (const row of rows) {
      if (row.nilai_tugas === '' || row.nilai_uts === '' || row.nilai_uas === '') {
        toast.warning(`Lengkapi nilai tugas, UTS, dan UAS untuk ${row.nama}.`);
        return;
      }
      const vals = [Number(row.nilai_tugas), Number(row.nilai_uts), Number(row.nilai_uas)];
      if (vals.some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
        toast.warning(`Nilai untuk ${row.nama} harus berada di rentang 0 - 100.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = rows.map((r) => ({
        id_krs_detail: r.id_krs_detail,
        nama: r.nama,
        nilai_tugas: Number(r.nilai_tugas),
        nilai_uts: Number(r.nilai_uts),
        nilai_uas: Number(r.nilai_uas),
      }));
      const res = await dosenService.saveNilaiKelas(selectedClassId, payload);
      toast.success(res?.message || 'Nilai mahasiswa berhasil disimpan.');
      await loadNilai(selectedClassId);
    } catch (err) {
      toast.error(parseApiError(err, 'Gagal menyimpan nilai mahasiswa.').message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Input & Pengelolaan Nilai"
        description="Input nilai tugas (30%), UTS (30%), dan UAS (40%). Sistem otomatis menghitung nilai akhir, huruf, dan bobot mutu berdasarkan skala nilai (UC-D05, INC-02)."
      />

      {classesError && <ErrorState message={classesError} onRetry={reloadClasses} />}

      {loadingClasses ? (
        <LoadingState message="Memuat daftar kelas..." />
      ) : classes.length === 0 ? (
        <div className="card">
          <EmptyState title="Belum Ada Kelas Diampu" description="Anda belum mengampu kelas apa pun." />
        </div>
      ) : (
        <>
          <div className="card mb-16">
            <div className="card-body">
              <label htmlFor="select-kelas-nilai" className="form-label">
                Pilih Kelas
              </label>
              <select
                id="select-kelas-nilai"
                className="form-control"
                style={{ maxWidth: 480 }}
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c.id_kelas} value={String(c.id_kelas)}>
                    {c.nama_kelas} — {c.nama_matakuliah}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <ErrorState message={error} onRetry={() => loadNilai(selectedClassId)} />}

          {loading ? (
            <div className="card">
              <LoadingState message="Memuat daftar nilai peserta..." />
            </div>
          ) : rows.length === 0 ? (
            <div className="card">
              <EmptyState
                title="Belum Ada Peserta Aktif"
                description="Nilai hanya dapat diinput untuk mahasiswa aktif pada kelas ini."
              />
            </div>
          ) : (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Daftar Nilai Peserta ({rows.length} Mahasiswa)</h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleSaveAll}
                  disabled={saving}
                >
                  <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Semua Nilai'}
                </button>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>NIM</th>
                      <th>Nama Mahasiswa</th>
                      <th style={{ width: 110 }}>Tugas</th>
                      <th style={{ width: 110 }}>UTS</th>
                      <th style={{ width: 110 }}>UAS</th>
                      <th>Nilai Akhir</th>
                      <th>Huruf / Mutu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id_krs_detail}>
                        <td className="mono">{row.nim}</td>
                        <td>
                          <strong>{row.nama}</strong>
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="form-control"
                            value={row.nilai_tugas}
                            onChange={(e) =>
                              handleScoreChange(row.id_krs_detail, 'nilai_tugas', e.target.value)
                            }
                            aria-label={`Nilai tugas ${row.nama}`}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="form-control"
                            value={row.nilai_uts}
                            onChange={(e) =>
                              handleScoreChange(row.id_krs_detail, 'nilai_uts', e.target.value)
                            }
                            aria-label={`Nilai UTS ${row.nama}`}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="form-control"
                            value={row.nilai_uas}
                            onChange={(e) =>
                              handleScoreChange(row.id_krs_detail, 'nilai_uas', e.target.value)
                            }
                            aria-label={`Nilai UAS ${row.nama}`}
                          />
                        </td>
                        <td>
                          <strong>{formatScore(row.nilai_akhir)}</strong>
                        </td>
                        <td>
                          {row.nilai_huruf ? (
                            <StatusBadge variant={row.bobot_mutu >= 3 ? 'success' : 'info'}>
                              {row.nilai_huruf} ({formatScore(row.bobot_mutu)})
                            </StatusBadge>
                          ) : (
                            <StatusBadge variant="neutral">Belum Lengkap</StatusBadge>
                          )}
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
