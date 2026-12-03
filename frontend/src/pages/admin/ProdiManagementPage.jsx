import { Edit2, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/layout/PageHeader';
import { useCrudResource } from '../../hooks/useCrudResource';
import { adminService } from '../../services/adminService';
import { validateRequired } from '../../utils/validators';

const INITIAL_FORM = { fakultas_id: '', kode_prodi: '', nama_prodi: '' };

export function ProdiManagementPage() {
  const [fakultasList, setFakultasList] = useState([]);
  const [fakultasFilter, setFakultasFilter] = useState('');

  const loadRefs = useCallback(async () => {
    try {
      const data = await adminService.fakultas.list();
      setFakultasList(Array.isArray(data) ? data : []);
    } catch {
      // Error utama ditangani oleh fetch utama
    }
  }, []);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const crud = useCrudResource({
    service: adminService.prodi,
    entityLabel: 'program studi',
    idKey: 'id_prodi',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      fakultas_id: row.fakultas_id ? String(row.fakultas_id) : '',
      kode_prodi: row.kode_prodi,
      nama_prodi: row.nama_prodi,
    }),
    validate: (form) =>
      validateRequired(
        [
          { name: 'fakultas_id', label: 'Fakultas' },
          { name: 'kode_prodi', label: 'Kode Prodi' },
          { name: 'nama_prodi', label: 'Nama Prodi' },
        ],
        form,
      ),
    afterSave: loadRefs,
  });

  const filteredItems = useMemo(() => {
    if (!fakultasFilter) return crud.items;
    return crud.items.filter((p) => String(p.fakultas_id) === fakultasFilter);
  }, [crud.items, fakultasFilter]);

  const columns = [
    { key: 'kode_prodi', label: 'Kode Prodi', render: (r) => <span className="mono">{r.kode_prodi}</span> },
    { key: 'nama_prodi', label: 'Nama Program Studi', render: (r) => <strong>{r.nama_prodi}</strong> },
    {
      key: 'nama_fakultas',
      label: 'Fakultas',
      render: (r) => r.nama_fakultas || r.fakultas?.nama_fakultas || '-',
    },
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
        description="Kelola daftar program studi dan fakultas induknya di perguruan tinggi (UC-A02)."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Prodi
          </button>
        }
      />

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_prodi"
        loading={crud.loading}
        searchPlaceholder="Cari kode, nama prodi, atau fakultas..."
        searchKeys={['kode_prodi', 'nama_prodi', 'nama_fakultas']}
        toolbarExtra={
          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 210 }}
            value={fakultasFilter}
            onChange={(e) => setFakultasFilter(e.target.value)}
            aria-label="Filter fakultas"
          >
            <option value="">Semua Fakultas</option>
            {fakultasList.map((f) => (
              <option key={f.id} value={String(f.id)}>
                {f.kode_fakultas} — {f.nama_fakultas}
              </option>
            ))}
          </select>
        }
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
            label="Fakultas"
            name="fakultas_id"
            type="select"
            value={crud.form.fakultas_id}
            onChange={crud.handleChange}
            error={crud.fieldErrors.fakultas_id}
            required
            options={fakultasList.map((f) => ({
              value: String(f.id),
              label: `${f.kode_fakultas} — ${f.nama_fakultas}`,
            }))}
          />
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
