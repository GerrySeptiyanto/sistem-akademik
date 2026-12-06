import { CalendarClock, Edit2, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDateTime, getKrsWindowStatus } from '../../utils/formatters';
import { validatePositiveNumber, validateRequired } from '../../utils/validators';

export function JadwalKrsManagementPage() {
  const toast = useToast();
  const [periodes, setPeriodes] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ max_sks: '', krs_buka: '', krs_tutup: '', status_aktif: false });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.periode.list();
      setPeriodes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat jadwal KRS.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminService.periode
      .list()
      .then((data) => {
        if (!active) return;
        setPeriodes(Array.isArray(data) ? data : []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(parseApiError(err, 'Gagal memuat jadwal KRS.').message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activePeriode = useMemo(() => periodes.find((p) => Boolean(p.status_aktif)), [periodes]);
  const activeWindow = useMemo(
    () => (activePeriode ? getKrsWindowStatus(activePeriode) : null),
    [activePeriode],
  );

  const filteredPeriodes = useMemo(() => {
    if (statusFilter === 'aktif') return periodes.filter((p) => Boolean(p.status_aktif));
    if (statusFilter === 'nonaktif') return periodes.filter((p) => !p.status_aktif);
    return periodes;
  }, [periodes, statusFilter]);

  function openScheduleModal(row) {
    setEditing(row);
    setForm({
      max_sks: String(row.max_sks),
      krs_buka: row.krs_buka ? String(row.krs_buka).slice(0, 16) : '',
      krs_tutup: row.krs_tutup ? String(row.krs_tutup).slice(0, 16) : '',
      status_aktif: Boolean(row.status_aktif),
    });
    setFieldErrors({});
    setFormError('');
  }

  function handleChange(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    const errors = validateRequired(
      [
        { name: 'max_sks', label: 'Maksimal SKS' },
        { name: 'krs_buka', label: 'Waktu KRS Buka' },
        { name: 'krs_tutup', label: 'Waktu KRS Tutup' },
      ],
      form,
    );
    const sksErr = validatePositiveNumber(form.max_sks, 'Maksimal SKS');
    if (!errors.max_sks && sksErr) errors.max_sks = sksErr;
    if (!errors.krs_buka && !errors.krs_tutup && new Date(form.krs_tutup) <= new Date(form.krs_buka)) {
      errors.krs_tutup = 'Waktu KRS tutup harus setelah waktu KRS buka.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      await adminService.updateJadwalKrs(editing.id_periode, form);
      toast.success('Jadwal KRS berhasil diperbarui.');
      setEditing(null);
      await loadData();
    } catch (err) {
      const parsed = parseApiError(err, 'Gagal memperbarui jadwal KRS.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      toast.error(parsed.message);
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'periode',
      label: 'Periode Akademik',
      render: (r) => (
        <div>
          <strong>{r.tahun_ajaran}</strong> — {r.semester}
        </div>
      ),
    },
    {
      key: 'status_aktif',
      label: 'Status Periode',
      render: (r) => (
        <StatusBadge variant={r.status_aktif ? 'success' : 'neutral'}>
          {r.status_aktif ? 'Aktif' : 'Nonaktif'}
        </StatusBadge>
      ),
    },
    {
      key: 'max_sks',
      label: 'Batas SKS',
      render: (r) => <span className="tabular-nums">{r.max_sks} SKS</span>,
    },
    { key: 'krs_buka', label: 'KRS Dibuka', render: (r) => formatDateTime(r.krs_buka) },
    { key: 'krs_tutup', label: 'KRS Ditutup', render: (r) => formatDateTime(r.krs_tutup) },
    {
      key: 'krs_status',
      label: 'Status Pengisian KRS',
      render: (r) => {
        const win = getKrsWindowStatus(r);
        return (
          <StatusBadge variant={win.open ? 'success' : 'warning'}>
            {win.open ? 'Sedang Dibuka' : 'Ditutup'}
          </StatusBadge>
        );
      },
    },
    {
      key: 'actions',
      label: 'Aksi',
      align: 'right',
      render: (r) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openScheduleModal(r)}
          >
            <Edit2 size={14} /> Atur Jadwal
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manajemen Jadwal KRS"
        description="Atur jadwal buka-tutup pengisian KRS, batas maksimal SKS, dan periode akademik aktif."
      />

      <div className="alert alert-info">
        <div className="alert-content">
          <CalendarClock size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            Mahasiswa hanya dapat mengambil atau membatalkan kelas apabila periode berstatus{' '}
            <strong>Aktif</strong> dan waktu saat ini berada di antara <strong>KRS Buka</strong>{' '}
            dan <strong>KRS Tutup</strong>.
          </div>
        </div>
      </div>

      {!loading && !error && (
        <div className="summary-strip" aria-label="Ringkasan jadwal KRS">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Periode Aktif</span>
            <span className="summary-strip-value">
              {activePeriode ? `${activePeriode.tahun_ajaran} (${activePeriode.semester})` : 'Tidak ada'}
            </span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Status Jendela KRS</span>
            <StatusBadge variant={activeWindow?.open ? 'success' : 'warning'}>
              {activeWindow?.open ? 'Sedang Dibuka' : 'Ditutup'}
            </StatusBadge>
          </div>
          {activePeriode && (
            <div className="summary-strip-item">
              <span className="summary-strip-label">Batas Maks. SKS</span>
              <span className="summary-strip-value">{activePeriode.max_sks} SKS</span>
            </div>
          )}
        </div>
      )}

      {error && <ErrorState message={error} onRetry={loadData} />}

      <DataTable
        columns={columns}
        data={filteredPeriodes}
        rowKey="id_periode"
        loading={loading}
        searchPlaceholder="Cari periode..."
        searchKeys={['tahun_ajaran', 'semester']}
        toolbarExtra={
          <>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 165 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter status periode"
            >
              <option value="">Semua Status</option>
              <option value="aktif">Periode Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
            {statusFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setStatusFilter('')}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </>
        }
      />

      <Modal
        open={Boolean(editing)}
        title={`Atur Jadwal KRS — ${editing?.tahun_ajaran} (${editing?.semester})`}
        onClose={() => !saving && setEditing(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditing(null)}
              disabled={saving}
            >
              Batal
            </button>
            <button
              type="submit"
              form="jadwal-krs-form"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
            </button>
          </>
        }
      >
        <form id="jadwal-krs-form" onSubmit={handleSave} noValidate>
          {formError && <div className="alert alert-danger">{formError}</div>}
          <FormField
            label="Batas Maksimal SKS"
            name="max_sks"
            type="number"
            min="1"
            max="30"
            value={form.max_sks}
            onChange={handleChange}
            error={fieldErrors.max_sks}
            required
          />
          <FormField
            label="Waktu KRS Dibuka"
            name="krs_buka"
            type="datetime-local"
            value={form.krs_buka}
            onChange={handleChange}
            error={fieldErrors.krs_buka}
            required
          />
          <FormField
            label="Waktu KRS Ditutup"
            name="krs_tutup"
            type="datetime-local"
            value={form.krs_tutup}
            onChange={handleChange}
            error={fieldErrors.krs_tutup}
            required
          />
          <FormField
            label="Aktifkan Periode Ini"
            name="status_aktif"
            type="checkbox"
            value={form.status_aktif}
            onChange={handleChange}
          />
        </form>
      </Modal>
    </div>
  );
}
