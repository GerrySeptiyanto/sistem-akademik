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

const INITIAL_FORM = { kode_prodi: '', nama_prodi: '' };

export function ProdiManagementPage() {
  const crud = useCrudResource({
    service: adminService.prodi,
    entityLabel: 'program studi',
    idKey: 'id_prodi',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      kode_prodi: row.kode_prodi,
      nama_prodi: row.nama_prodi,
    }),
    validate: (form) =>
      validateRequired(
        [
          { name: 'kode_prodi', label: 'Kode Prodi' },
          { name: 'nama_prodi', label: 'Nama Prodi' },
        ],
        form,
      ),
  });

  const columns = [
    { key: 'kode_prodi', label: 'Kode Prodi', render: (r) => <span className="mono">{r.kode_prodi}</span> },
    { key: 'nama_prodi', label: 'Nama Program Studi', render: (r) => <strong>{r.nama_prodi}</strong> },
    { key: 'jumlah_mahasiswa', label: 'Jumlah Mahasiswa', render: (r) => r.jumlah_mahasiswa ?? 0 },
    { key: 'jumlah_matakuliah', label: 'Jumlah Mata Kuliah', render: (r) => r.jumlah_matakuliah ?? 0 },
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
        title="Manajemen Program Studi"
        description="Kelola daftar program studi di perguruan tinggi (UC-A02)."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Prodi
          </button>
        }
      />

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={crud.items}
        rowKey="id_prodi"
        loading={crud.loading}
        searchPlaceholder="Cari kode atau nama prodi..."
        searchKeys={['kode_prodi', 'nama_prodi']}
      />

      <Modal
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah Program Studi' : 'Tambah Program Studi'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="prodi-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="prodi-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <FormField
            label="Kode Program Studi"
            name="kode_prodi"
            value={crud.form.kode_prodi}
            onChange={crud.handleChange}
            error={crud.fieldErrors.kode_prodi}
            placeholder="Contoh: TI"
            required
          />
          <FormField
            label="Nama Program Studi"
            name="nama_prodi"
            value={crud.form.nama_prodi}
            onChange={crud.handleChange}
            error={crud.fieldErrors.nama_prodi}
            placeholder="Contoh: Teknik Informatika"
            required
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Program Studi"
        message={`Hapus program studi "${crud.deleteTarget?.nama_prodi}"? Prodi yang masih memiliki mahasiswa atau mata kuliah tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
