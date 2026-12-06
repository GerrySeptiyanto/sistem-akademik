import { Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { useCrudResource } from '../../hooks/useCrudResource';
import { adminService } from '../../services/adminService';
import { formatDateTime } from '../../utils/formatters';
import { validatePositiveNumber, validateRequired } from '../../utils/validators';

const INITIAL_FORM = {
  tahun_ajaran: '',
  semester: 'Ganjil',
  status_aktif: false,
  max_sks: '24',
  krs_buka: '',
  krs_tutup: '',
};

export function PeriodeManagementPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const crud = useCrudResource({
    service: adminService.periode,
    entityLabel: 'periode akademik',
    idKey: 'id_periode',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      tahun_ajaran: row.tahun_ajaran,
      semester: row.semester,
      status_aktif: Boolean(row.status_aktif),
      max_sks: String(row.max_sks),
      krs_buka: row.krs_buka ? String(row.krs_buka).slice(0, 16) : '',
      krs_tutup: row.krs_tutup ? String(row.krs_tutup).slice(0, 16) : '',
    }),
    validate: (form) => {
      const errors = validateRequired(
        [
          { name: 'tahun_ajaran', label: 'Tahun Ajaran' },
          { name: 'semester', label: 'Semester' },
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
      return errors;
    },
  });

  const activePeriode = useMemo(
    () => crud.items.find((p) => Boolean(p.status_aktif)),
    [crud.items],
  );

  const filteredItems = useMemo(() => {
    if (statusFilter === 'aktif') return crud.items.filter((p) => Boolean(p.status_aktif));
    if (statusFilter === 'nonaktif') return crud.items.filter((p) => !p.status_aktif);
    return crud.items;
  }, [crud.items, statusFilter]);

  const columns = [
    {
      key: 'tahun_ajaran',
      label: 'Tahun Ajaran',
      render: (r) => <strong>{r.tahun_ajaran}</strong>,
    },
    {
      key: 'semester',
      label: 'Semester',
      render: (r) => <StatusBadge variant="sage">{r.semester}</StatusBadge>,
    },
    {
      key: 'status_aktif',
      label: 'Status',
      render: (r) => (
        <StatusBadge variant={r.status_aktif ? 'success' : 'neutral'}>
          {r.status_aktif ? 'Aktif' : 'Nonaktif'}
        </StatusBadge>
      ),
    },
    {
      key: 'max_sks',
      label: 'Maks. SKS',
      render: (r) => <span className="tabular-nums">{r.max_sks} SKS</span>,
    },
    { key: 'krs_buka', label: 'KRS Buka', render: (r) => formatDateTime(r.krs_buka) },
    { key: 'krs_tutup', label: 'KRS Tutup', render: (r) => formatDateTime(r.krs_tutup) },
    {
      key: 'actions',
      label: 'Aksi',
      align: 'right',
      render: (r) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => crud.openEdit(r)}>
            <Edit2 size={14} /> Ubah
          </button>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => crud.setDeleteTarget(r)}
          >
            <Trash2 size={14} /> Hapus
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manajemen Periode Akademik"
        description="Kelola tahun ajaran, semester, status periode aktif, batas SKS, dan waktu KRS."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Periode
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan periode akademik">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Periode</span>
            <span className="summary-strip-value">{crud.items.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Periode Aktif</span>
            <span className="summary-strip-value">
              {activePeriode ? `${activePeriode.tahun_ajaran} (${activePeriode.semester})` : 'Belum ada'}
            </span>
          </div>
          {activePeriode && (
            <div className="summary-strip-item">
              <span className="summary-strip-label">Batas SKS Aktif</span>
              <span className="summary-strip-value">{activePeriode.max_sks} SKS</span>
            </div>
          )}
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_periode"
        loading={crud.loading}
        searchPlaceholder="Cari tahun ajaran atau semester..."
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
              <option value="aktif">Aktif</option>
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
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah Periode Akademik' : 'Tambah Periode Akademik'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="periode-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="periode-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <div className="grid-2">
            <FormField
              label="Tahun Ajaran"
              name="tahun_ajaran"
              value={crud.form.tahun_ajaran}
              onChange={crud.handleChange}
              error={crud.fieldErrors.tahun_ajaran}
              placeholder="Contoh: 2026/2027"
              required
            />
            <FormField
              label="Semester"
              name="semester"
              type="select"
              value={crud.form.semester}
              onChange={crud.handleChange}
              error={crud.fieldErrors.semester}
              required
              options={[
                { value: 'Ganjil', label: 'Ganjil' },
                { value: 'Genap', label: 'Genap' },
                { value: 'Antara', label: 'Antara / Pendek' },
              ]}
            />
          </div>

          <FormField
            label="Batas Maksimal SKS"
            name="max_sks"
            type="number"
            min="1"
            max="30"
            value={crud.form.max_sks}
            onChange={crud.handleChange}
            error={crud.fieldErrors.max_sks}
            required
          />

          <div className="grid-2">
            <FormField
              label="KRS Buka"
              name="krs_buka"
              type="datetime-local"
              value={crud.form.krs_buka}
              onChange={crud.handleChange}
              error={crud.fieldErrors.krs_buka}
              required
            />
            <FormField
              label="KRS Tutup"
              name="krs_tutup"
              type="datetime-local"
              value={crud.form.krs_tutup}
              onChange={crud.handleChange}
              error={crud.fieldErrors.krs_tutup}
              required
            />
          </div>

          <FormField
            label="Jadikan Periode Aktif"
            name="status_aktif"
            type="checkbox"
            value={crud.form.status_aktif}
            onChange={crud.handleChange}
            hint="Mengaktifkan periode ini akan menonaktifkan periode aktif sebelumnya."
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Periode Akademik"
        message={`Hapus periode "${crud.deleteTarget?.tahun_ajaran} (${crud.deleteTarget?.semester})"? Periode yang sudah dipakai kelas atau KRS tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
