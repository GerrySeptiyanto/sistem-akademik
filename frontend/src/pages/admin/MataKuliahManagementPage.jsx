import { Edit2, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/layout/PageHeader';
import { useCrudResource } from '../../hooks/useCrudResource';
import { adminService } from '../../services/adminService';
import { validatePositiveNumber, validateRequired } from '../../utils/validators';

const INITIAL_FORM = {
  id_prodi: '',
  kode_matakuliah: '',
  nama_matakuliah: '',
  sks: '3',
  semester_standar: '1',
};

export function MataKuliahManagementPage() {
  const [prodiList, setProdiList] = useState([]);
  const [prodiFilter, setProdiFilter] = useState('');

  useEffect(() => {
    adminService.prodi
      .list()
      .then((res) => setProdiList(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  const crud = useCrudResource({
    service: adminService.mataKuliah,
    entityLabel: 'mata kuliah',
    idKey: 'id_matakuliah',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      id_prodi: String(row.id_prodi),
      kode_matakuliah: row.kode_matakuliah,
      nama_matakuliah: row.nama_matakuliah,
      sks: String(row.sks),
      semester_standar: String(row.semester_standar),
    }),
    validate: (form) => {
      const errors = validateRequired(
        [
          { name: 'id_prodi', label: 'Program Studi' },
          { name: 'kode_matakuliah', label: 'Kode Mata Kuliah' },
          { name: 'nama_matakuliah', label: 'Nama Mata Kuliah' },
          { name: 'sks', label: 'SKS' },
          { name: 'semester_standar', label: 'Semester Standar' },
        ],
        form,
      );
      const sksErr = validatePositiveNumber(form.sks, 'SKS');
      if (!errors.sks && sksErr) errors.sks = sksErr;
      const semErr = validatePositiveNumber(form.semester_standar, 'Semester standar');
      if (!errors.semester_standar && semErr) errors.semester_standar = semErr;
      return errors;
    },
  });

  const filteredItems = useMemo(() => {
    if (!prodiFilter) return crud.items;
    return crud.items.filter((m) => String(m.id_prodi) === prodiFilter);
  }, [crud.items, prodiFilter]);

  const columns = [
    { key: 'kode_matakuliah', label: 'Kode', render: (r) => <span className="mono">{r.kode_matakuliah}</span> },
    { key: 'nama_matakuliah', label: 'Nama Mata Kuliah', render: (r) => <strong>{r.nama_matakuliah}</strong> },
    { key: 'nama_prodi', label: 'Program Studi' },
    { key: 'sks', label: 'SKS' },
    { key: 'semester_standar', label: 'Semester' },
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
        title="Manajemen Mata Kuliah"
        description="Kelola daftar mata kuliah, bobot SKS, semester standar, dan program studi (UC-A05)."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Mata Kuliah
          </button>
        }
      />

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_matakuliah"
        loading={crud.loading}
        searchPlaceholder="Cari kode atau nama mata kuliah..."
        searchKeys={['kode_matakuliah', 'nama_matakuliah', 'nama_prodi']}
        toolbarExtra={
          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 190 }}
            value={prodiFilter}
            onChange={(e) => setProdiFilter(e.target.value)}
            aria-label="Filter program studi"
          >
            <option value="">Semua Program Studi</option>
            {prodiList.map((p) => (
              <option key={p.id_prodi} value={String(p.id_prodi)}>
                {p.nama_prodi}
              </option>
            ))}
          </select>
        }
      />

      <Modal
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah Mata Kuliah' : 'Tambah Mata Kuliah'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="matakuliah-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="matakuliah-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <FormField
            label="Program Studi"
            name="id_prodi"
            type="select"
            value={crud.form.id_prodi}
            onChange={crud.handleChange}
            error={crud.fieldErrors.id_prodi}
            required
            options={prodiList.map((p) => ({
              value: String(p.id_prodi),
              label: `${p.kode_prodi} — ${p.nama_prodi}`,
            }))}
          />
          <FormField
            label="Kode Mata Kuliah"
            name="kode_matakuliah"
            value={crud.form.kode_matakuliah}
            onChange={crud.handleChange}
            error={crud.fieldErrors.kode_matakuliah}
            placeholder="Contoh: TI101"
            required
          />
          <FormField
            label="Nama Mata Kuliah"
            name="nama_matakuliah"
            value={crud.form.nama_matakuliah}
            onChange={crud.handleChange}
            error={crud.fieldErrors.nama_matakuliah}
            placeholder="Contoh: Pemrograman Berorientasi Platform"
            required
          />
          <div className="grid-2">
            <FormField
              label="SKS"
              name="sks"
              type="number"
              min="1"
              max="6"
              value={crud.form.sks}
              onChange={crud.handleChange}
              error={crud.fieldErrors.sks}
              required
            />
            <FormField
              label="Semester Standar"
              name="semester_standar"
              type="number"
              min="1"
              max="8"
              value={crud.form.semester_standar}
              onChange={crud.handleChange}
              error={crud.fieldErrors.semester_standar}
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Mata Kuliah"
        message={`Hapus mata kuliah "${crud.deleteTarget?.nama_matakuliah}"? Mata kuliah yang sudah dibuka menjadi kelas tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
