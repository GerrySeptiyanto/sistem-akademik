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

const INITIAL_FORM = { nim: '', nama: '', id_prodi: '', id_user: '' };

export function MahasiswaManagementPage() {
  const [prodiList, setProdiList] = useState([]);
  const [userList, setUserList] = useState([]);
  const [prodiFilter, setProdiFilter] = useState('');

  const loadRefs = useCallback(async () => {
    try {
      const [prodis, users] = await Promise.all([
        adminService.prodi.list(),
        adminService.users.list(),
      ]);
      setProdiList(Array.isArray(prodis) ? prodis : []);
      setUserList(Array.isArray(users) ? users : []);
    } catch {
      // Error utama ditangani oleh fetch utama
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([adminService.prodi.list(), adminService.users.list()])
      .then(([prodis, users]) => {
        if (!active) return;
        setProdiList(Array.isArray(prodis) ? prodis : []);
        setUserList(Array.isArray(users) ? users : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const crud = useCrudResource({
    service: adminService.mahasiswa,
    entityLabel: 'mahasiswa',
    idKey: 'id_mahasiswa',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      nim: row.nim,
      nama: row.nama,
      id_prodi: String(row.id_prodi),
      id_user: String(row.id_user),
    }),
    validate: (form) =>
      validateRequired(
        [
          { name: 'nim', label: 'NIM' },
          { name: 'nama', label: 'Nama Lengkap' },
          { name: 'id_prodi', label: 'Program Studi' },
          { name: 'id_user', label: 'Akun User' },
        ],
        form,
      ),
    afterSave: loadRefs,
  });

  const availableMahasiswaUsers = useMemo(() => {
    const usedIds = new Set(
      crud.items
        .filter((m) => m.id_mahasiswa !== crud.editingItem?.id_mahasiswa)
        .map((m) => Number(m.id_user)),
    );
    return userList
      .filter((u) => u.role === 'mahasiswa' && !usedIds.has(Number(u.id_user)))
      .map((u) => ({ value: String(u.id_user), label: u.username }));
  }, [userList, crud.items, crud.editingItem]);

  const filteredItems = useMemo(() => {
    if (!prodiFilter) return crud.items;
    return crud.items.filter((m) => String(m.id_prodi) === prodiFilter);
  }, [crud.items, prodiFilter]);

  const columns = [
    { key: 'nim', label: 'NIM', render: (r) => <span className="code-tag">{r.nim}</span> },
    { key: 'nama', label: 'Nama Mahasiswa', render: (r) => <strong>{r.nama}</strong> },
    {
      key: 'nama_prodi',
      label: 'Program Studi',
      render: (r) => <StatusBadge variant="sage">{r.nama_prodi || '-'}</StatusBadge>,
    },
    {
      key: 'username',
      label: 'Akun User',
      render: (r) => <span className="mono text-secondary">@{r.username}</span>,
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
        title="Manajemen Mahasiswa"
        description="Kelola data induk mahasiswa serta tautkan dengan program studi dan akun pengguna."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Mahasiswa
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan mahasiswa">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Mahasiswa</span>
            <span className="summary-strip-value">{filteredItems.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Program Studi</span>
            <span className="summary-strip-value">{prodiList.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Akun Tersedia Ditautkan</span>
            <span className="summary-strip-value">{availableMahasiswaUsers.length}</span>
          </div>
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_mahasiswa"
        loading={crud.loading}
        searchPlaceholder="Cari NIM, nama, atau prodi..."
        searchKeys={['nim', 'nama', 'nama_prodi', 'username']}
        toolbarExtra={
          <>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 195 }}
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
            {prodiFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setProdiFilter('')}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </>
        }
      />

      <Modal
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah Data Mahasiswa' : 'Tambah Mahasiswa Baru'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="mahasiswa-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="mahasiswa-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <FormField
            label="NIM"
            name="nim"
            value={crud.form.nim}
            onChange={crud.handleChange}
            error={crud.fieldErrors.nim}
            placeholder="Contoh: 672024045"
            required
          />
          <FormField
            label="Nama Lengkap"
            name="nama"
            value={crud.form.nama}
            onChange={crud.handleChange}
            error={crud.fieldErrors.nama}
            placeholder="Nama mahasiswa"
            required
          />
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
            label="Akun User (Role Mahasiswa)"
            name="id_user"
            type="select"
            value={crud.form.id_user}
            onChange={crud.handleChange}
            error={crud.fieldErrors.id_user}
            hint="Buat akun dengan role mahasiswa di menu Manajemen User terlebih dahulu."
            required
            options={availableMahasiswaUsers}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Data Mahasiswa"
        message={`Hapus mahasiswa "${crud.deleteTarget?.nama}" (${crud.deleteTarget?.nim})? Mahasiswa yang sudah memiliki KRS tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
