import { CalendarClock, Edit2, Plus, RotateCcw } from 'lucide-react';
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
import {
  INITIAL_PERIODE_FORM,
  SEMESTER_OPTIONS,
  validatePeriodeForm,
} from '../../utils/validators';

export function JadwalKrsManagementPage() {
  const toast = useToast();
  const [periodes, setPeriodes] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_PERIODE_FORM);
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

  function openCreateModal() {
    setEditing(null);
    setForm(INITIAL_PERIODE_FORM);
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  }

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
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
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
    const errors = validatePeriodeForm(form, { requireIdentity: !editing });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await adminService.updateJadwalKrs(editing.id_periode, form);
        toast.success('Jadwal KRS berhasil diperbarui.');
      } else {
        await adminService.periode.create(form);
        toast.success('Jadwal KRS berhasil ditambahkan.');
      }
      setModalOpen(false);
      setEditing(null);
      await loadData();
    } catch (err) {
      const parsed = parseApiError(err, 'Gagal menyimpan jadwal KRS.');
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
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} /> Tambah Jadwal KRS
          </button>
        }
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
        open={modalOpen}
        title={
          editing
            ? `Atur Jadwal KRS — ${editing.tahun_ajaran} (${editing.semester})`
            : 'Tambah Jadwal KRS'
        }
        onClose={closeModal}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={closeModal}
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
              {saving ? 'Menyimpan...' : editing ? 'Simpan Jadwal' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="jadwal-krs-form" onSubmit={handleSave} noValidate>
          {formError && <div className="alert alert-danger">{formError}</div>}
          {!editing && (
            <div className="grid-2">
              <FormField
                label="Tahun Ajaran"
                name="tahun_ajaran"
                value={form.tahun_ajaran}
                onChange={handleChange}
                error={fieldErrors.tahun_ajaran}
                placeholder="Contoh: 2026/2027"
                required
              />
              <FormField
                label="Semester"
                name="semester"
                type="select"
                value={form.semester}
                onChange={handleChange}
                error={fieldErrors.semester}
                required
                options={SEMESTER_OPTIONS}
              />
            </div>
          )}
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
            hint="Mengaktifkan periode ini akan menonaktifkan periode aktif sebelumnya."
          />
        </form>
      </Modal>
    </div>
  );
}
