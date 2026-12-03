import { Edit2, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/layout/PageHeader';
import { useCrudResource } from '../../hooks/useCrudResource';
import { adminService } from '../../services/adminService';
import { validateRequired } from '../../utils/validators';

const INITIAL_FORM = { kode_fakultas: '', nama_fakultas: '' };

export function FakultasManagementPage() {
  const crud = useCrudResource({
    service: adminService.fakultas,
    entityLabel: 'fakultas',
    idKey: 'id',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      kode_fakultas: row.kode_fakultas,
      nama_fakultas: row.nama_fakultas,
    }),
    validate: (form) =>
      validateRequired(
        [
          { name: 'kode_fakultas', label: 'Kode Fakultas' },
          { name: 'nama_fakultas', label: 'Nama Fakultas' },
        ],
        form,
      ),
  });

  const columns = [
    {
      key: 'kode_fakultas',
      label: 'Kode Fakultas',
      render: (r) => <span className="mono">{r.kode_fakultas}</span>,
    },
    {
      key: 'nama_fakultas',
      label: 'Nama Fakultas',
      render: (r) => <strong>{r.nama_fakultas}</strong>,
    },
    {
      key: 'jumlah_prodi',
      label: 'Jumlah Program Studi',
      render: (r) => r.jumlah_prodi ?? 0,
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (r) => (
        <div className="table-actions">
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
        title="Manajemen Fakultas"
        description="Kelola daftar fakultas sebagai induk program studi di perguruan tinggi."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Fakultas
          </button>
        }
      />

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={crud.items}
        rowKey="id"
        loading={crud.loading}
        searchPlaceholder="Cari kode atau nama fakultas..."
        searchKeys={['kode_fakultas', 'nama_fakultas']}
      />

      <Modal
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah Fakultas' : 'Tambah Fakultas'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="fakultas-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="fakultas-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <FormField
            label="Kode Fakultas"
            name="kode_fakultas"
            value={crud.form.kode_fakultas}
            onChange={crud.handleChange}
            error={crud.fieldErrors.kode_fakultas}
            placeholder="Contoh: FTI"
            required
          />
          <FormField
            label="Nama Fakultas"
            name="nama_fakultas"
            value={crud.form.nama_fakultas}
            onChange={crud.handleChange}
            error={crud.fieldErrors.nama_fakultas}
            placeholder="Contoh: Fakultas Teknologi Informasi"
            required
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Fakultas"
        message={`Hapus fakultas "${crud.deleteTarget?.nama_fakultas}"? Fakultas yang masih memiliki program studi yang terhubung tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
