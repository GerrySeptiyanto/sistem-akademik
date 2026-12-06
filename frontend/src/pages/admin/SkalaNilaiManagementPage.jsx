import { Edit2, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { useCrudResource } from '../../hooks/useCrudResource';
import { adminService } from '../../services/adminService';
import { validateRequired } from '../../utils/validators';

const INITIAL_FORM = {
  nilai_min: '',
  nilai_max: '',
  nilai_huruf: '',
  bobot_mutu: '',
};

function getGradeBadgeVariant(huruf) {
  const grade = String(huruf || '').toUpperCase();
  if (grade.startsWith('A')) return 'success';
  if (grade.startsWith('B')) return 'sage';
  if (grade.startsWith('C')) return 'gold';
  if (grade.startsWith('D')) return 'warning';
  return 'danger';
}

export function SkalaNilaiManagementPage() {
  const crud = useCrudResource({
    service: adminService.skalaNilai,
    entityLabel: 'skala nilai',
    idKey: 'id_skala',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      nilai_min: String(row.nilai_min),
      nilai_max: String(row.nilai_max),
      nilai_huruf: row.nilai_huruf,
      bobot_mutu: String(row.bobot_mutu),
    }),
    validate: (form) => {
      const errors = validateRequired(
        [
          { name: 'nilai_min', label: 'Nilai Minimum' },
          { name: 'nilai_max', label: 'Nilai Maksimum' },
          { name: 'nilai_huruf', label: 'Nilai Huruf' },
          { name: 'bobot_mutu', label: 'Bobot Mutu' },
        ],
        form,
      );
      if (
        !errors.nilai_min &&
        !errors.nilai_max &&
        Number(form.nilai_min) > Number(form.nilai_max)
      ) {
        errors.nilai_min = 'Nilai minimum tidak boleh melebihi nilai maksimum.';
      }
      return errors;
    },
  });

  const maxBobot = useMemo(() => {
    if (crud.items.length === 0) return '0.00';
    const maxVal = Math.max(...crud.items.map((s) => Number(s.bobot_mutu || 0)));
    return maxVal.toFixed(2);
  }, [crud.items]);

  const columns = [
    {
      key: 'nilai_huruf',
      label: 'Nilai Huruf',
      render: (r) => (
        <StatusBadge variant={getGradeBadgeVariant(r.nilai_huruf)}>{r.nilai_huruf}</StatusBadge>
      ),
    },
    {
      key: 'nilai_min',
      label: 'Nilai Minimum',
      render: (r) => <span className="tabular-nums">{r.nilai_min}</span>,
    },
    {
      key: 'nilai_max',
      label: 'Nilai Maksimum',
      render: (r) => <span className="tabular-nums">{r.nilai_max}</span>,
    },
    {
      key: 'rentang',
      label: 'Rentang Skor',
      render: (r) => (
        <span className="code-tag tabular-nums">
          {r.nilai_min} – {r.nilai_max}
        </span>
      ),
    },
    {
      key: 'bobot_mutu',
      label: 'Bobot Mutu',
      render: (r) => <strong className="tabular-nums">{Number(r.bobot_mutu).toFixed(2)}</strong>,
    },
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
        title="Manajemen Skala Nilai"
        description="Atur rentang nilai angka, nilai huruf, dan bobot mutu sebagai acuan konversi transkrip."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Skala Nilai
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan skala nilai">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Jumlah Grade</span>
            <span className="summary-strip-value">{crud.items.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Bobot Mutu Tertinggi</span>
            <span className="summary-strip-value">{maxBobot}</span>
          </div>
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={crud.items}
        rowKey="id_skala"
        loading={crud.loading}
        searchPlaceholder="Cari nilai huruf atau bobot..."
        searchKeys={['nilai_huruf', 'nilai_min', 'nilai_max', 'bobot_mutu']}
      />

      <Modal
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah Skala Nilai' : 'Tambah Skala Nilai'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="skala-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="skala-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <div className="grid-2">
            <FormField
              label="Nilai Minimum"
              name="nilai_min"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={crud.form.nilai_min}
              onChange={crud.handleChange}
              error={crud.fieldErrors.nilai_min}
              required
            />
            <FormField
              label="Nilai Maksimum"
              name="nilai_max"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={crud.form.nilai_max}
              onChange={crud.handleChange}
              error={crud.fieldErrors.nilai_max}
              required
            />
          </div>
          <div className="grid-2">
            <FormField
              label="Nilai Huruf"
              name="nilai_huruf"
              value={crud.form.nilai_huruf}
              onChange={crud.handleChange}
              error={crud.fieldErrors.nilai_huruf}
              placeholder="Contoh: A, AB, B"
              required
            />
            <FormField
              label="Bobot Mutu"
              name="bobot_mutu"
              type="number"
              step="0.01"
              min="0"
              max="4"
              value={crud.form.bobot_mutu}
              onChange={crud.handleChange}
              error={crud.fieldErrors.bobot_mutu}
              placeholder="Contoh: 4.00"
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Skala Nilai"
        message={`Hapus aturan skala nilai huruf "${crud.deleteTarget?.nilai_huruf}"?`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
