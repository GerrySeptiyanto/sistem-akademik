import { Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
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
  const [semesterFilter, setSemesterFilter] = useState('');

  useEffect(() => {
    let active = true;
    adminService.prodi
      .list()
      .then((res) => {
        if (active) setProdiList(Array.isArray(res) ? res : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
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
    return crud.items.filter((m) => {
      if (prodiFilter && String(m.id_prodi) !== prodiFilter) return false;
      if (semesterFilter && String(m.semester_standar) !== semesterFilter) return false;
      return true;
    });
  }, [crud.items, prodiFilter, semesterFilter]);

  const totalSks = useMemo(
    () => filteredItems.reduce((sum, m) => sum + Number(m.sks || 0), 0),
    [filteredItems],
  );

  const hasFilter = Boolean(prodiFilter || semesterFilter);

  const columns = [
    {
      key: 'kode_matakuliah',
      label: 'Kode',
      render: (r) => <span className="code-tag">{r.kode_matakuliah}</span>,
    },
    {
      key: 'nama_matakuliah',
      label: 'Nama Mata Kuliah',
      render: (r) => <strong>{r.nama_matakuliah}</strong>,
    },
    {
      key: 'nama_prodi',
      label: 'Program Studi',
      render: (r) => <span className="text-secondary">{r.nama_prodi || '-'}</span>,
    },
    {
      key: 'sks',
      label: 'Bobot',
      render: (r) => (
        <StatusBadge variant="gold">
          <span className="tabular-nums">{r.sks} SKS</span>
        </StatusBadge>
      ),
    },
    {
      key: 'semester_standar',
      label: 'Semester',
      render: (r) => (
        <StatusBadge variant="sage">
          <span className="tabular-nums">Semester {r.semester_standar}</span>
        </StatusBadge>
      ),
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
        title="Manajemen Mata Kuliah"
        description="Kelola daftar mata kuliah kurikulum, bobot SKS, semester standar, dan program studi."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Mata Kuliah
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan mata kuliah">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Mata Kuliah</span>
            <span className="summary-strip-value">{filteredItems.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Bobot SKS</span>
            <span className="summary-strip-value">{totalSks} SKS</span>
          </div>
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_matakuliah"
        loading={crud.loading}
        searchPlaceholder="Cari kode atau nama mata kuliah..."
        searchKeys={['kode_matakuliah', 'nama_matakuliah', 'nama_prodi']}
        toolbarExtra={
          <>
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
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 155 }}
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              aria-label="Filter semester standar"
            >
              <option value="">Semua Semester</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {sem}
                </option>
              ))}
            </select>
            {hasFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setProdiFilter('');
                  setSemesterFilter('');
                }}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </>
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
