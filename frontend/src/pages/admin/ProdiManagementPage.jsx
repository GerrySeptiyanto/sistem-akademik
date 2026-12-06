import { Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
    let active = true;
    adminService.fakultas
      .list()
      .then((data) => {
        if (active) setFakultasList(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

  const totals = useMemo(
    () =>
      filteredItems.reduce(
        (acc, p) => ({
          mhs: acc.mhs + Number(p.jumlah_mahasiswa || 0),
          mk: acc.mk + Number(p.jumlah_matakuliah || 0),
        }),
        { mhs: 0, mk: 0 },
      ),
    [filteredItems],
  );

  const columns = [
    {
      key: 'kode_prodi',
      label: 'Kode Prodi',
      render: (r) => <span className="code-tag">{r.kode_prodi}</span>,
    },
    {
      key: 'nama_prodi',
      label: 'Nama Program Studi',
      render: (r) => <strong>{r.nama_prodi}</strong>,
    },
    {
      key: 'nama_fakultas',
      label: 'Fakultas Induk',
      render: (r) => (
        <span className="text-secondary">
          {r.nama_fakultas || r.fakultas?.nama_fakultas || '-'}
        </span>
      ),
    },
    {
      key: 'jumlah_mahasiswa',
      label: 'Mahasiswa',
      render: (r) => (
        <StatusBadge variant="sage">
          <span className="tabular-nums">{r.jumlah_mahasiswa ?? 0} Mhs</span>
        </StatusBadge>
      ),
    },
    {
      key: 'jumlah_matakuliah',
      label: 'Mata Kuliah',
      render: (r) => (
        <StatusBadge variant="gold">
          <span className="tabular-nums">{r.jumlah_matakuliah ?? 0} MK</span>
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
        title="Manajemen Program Studi"
        description="Kelola daftar program studi dan tautannya ke fakultas induk di perguruan tinggi."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Prodi
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan program studi">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Program Studi</span>
            <span className="summary-strip-value">{filteredItems.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Mahasiswa</span>
            <span className="summary-strip-value">{totals.mhs}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Mata Kuliah</span>
            <span className="summary-strip-value">{totals.mk}</span>
          </div>
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_prodi"
        loading={crud.loading}
        searchPlaceholder="Cari kode, nama prodi, atau fakultas..."
        searchKeys={['kode_prodi', 'nama_prodi', 'nama_fakultas']}
        toolbarExtra={
          <>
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
            {fakultasFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setFakultasFilter('')}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </>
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
