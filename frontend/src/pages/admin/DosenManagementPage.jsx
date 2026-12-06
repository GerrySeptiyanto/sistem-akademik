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

const INITIAL_FORM = { nidn: '', nama: '', id_user: '' };

export function DosenManagementPage() {
  const [userList, setUserList] = useState([]);
  const [assignmentFilter, setAssignmentFilter] = useState('');

  const loadRefs = useCallback(async () => {
    try {
      const users = await adminService.users.list();
      setUserList(Array.isArray(users) ? users : []);
    } catch {
      // Abaikan jika gagal mengambil daftar user
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminService.users
      .list()
      .then((users) => {
        if (active) setUserList(Array.isArray(users) ? users : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const crud = useCrudResource({
    service: adminService.dosen,
    entityLabel: 'dosen',
    idKey: 'id_dosen',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      nidn: row.nidn,
      nama: row.nama,
      id_user: String(row.id_user),
    }),
    validate: (form) =>
      validateRequired(
        [
          { name: 'nidn', label: 'NIDN' },
          { name: 'nama', label: 'Nama Dosen' },
          { name: 'id_user', label: 'Akun User' },
        ],
        form,
      ),
    afterSave: loadRefs,
  });

  const availableDosenUsers = useMemo(() => {
    const usedIds = new Set(
      crud.items
        .filter((d) => d.id_dosen !== crud.editingItem?.id_dosen)
        .map((d) => Number(d.id_user)),
    );
    return userList
      .filter((u) => u.role === 'dosen' && !usedIds.has(Number(u.id_user)))
      .map((u) => ({ value: String(u.id_user), label: u.username }));
  }, [userList, crud.items, crud.editingItem]);

  const filteredItems = useMemo(() => {
    if (assignmentFilter === 'assigned') {
      return crud.items.filter((d) => Number(d.jumlah_kelas || 0) > 0);
    }
    if (assignmentFilter === 'unassigned') {
      return crud.items.filter((d) => Number(d.jumlah_kelas || 0) === 0);
    }
    return crud.items;
  }, [crud.items, assignmentFilter]);

  const totalKelasDiampu = useMemo(
    () => crud.items.reduce((sum, d) => sum + Number(d.jumlah_kelas || 0), 0),
    [crud.items],
  );

  const columns = [
    { key: 'nidn', label: 'NIDN', render: (r) => <span className="code-tag">{r.nidn}</span> },
    { key: 'nama', label: 'Nama Dosen', render: (r) => <strong>{r.nama}</strong> },
    {
      key: 'username',
      label: 'Akun User',
      render: (r) => <span className="mono text-secondary">@{r.username}</span>,
    },
    {
      key: 'jumlah_kelas',
      label: 'Kelas Diampu',
      render: (r) => {
        const count = Number(r.jumlah_kelas ?? 0);
        return (
          <StatusBadge variant={count > 0 ? 'success' : 'neutral'}>
            <span className="tabular-nums">{count} Kelas</span>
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
        title="Manajemen Dosen"
        description="Kelola data dosen pengampu perkuliahan serta tautannya dengan akun pengguna."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah Dosen
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan dosen">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Dosen</span>
            <span className="summary-strip-value">{crud.items.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Kelas Diampu</span>
            <span className="summary-strip-value">{totalKelasDiampu}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Akun Tersedia Ditautkan</span>
            <span className="summary-strip-value">{availableDosenUsers.length}</span>
          </div>
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_dosen"
        loading={crud.loading}
        searchPlaceholder="Cari NIDN atau nama dosen..."
        searchKeys={['nidn', 'nama', 'username']}
        toolbarExtra={
          <>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 185 }}
              value={assignmentFilter}
              onChange={(e) => setAssignmentFilter(e.target.value)}
              aria-label="Filter status pengampuan"
            >
              <option value="">Semua Status Pengampuan</option>
              <option value="assigned">Sedang Mengampu Kelas</option>
              <option value="unassigned">Belum Mengampu Kelas</option>
            </select>
            {assignmentFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setAssignmentFilter('')}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </>
        }
      />

      <Modal
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah Data Dosen' : 'Tambah Dosen Baru'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="dosen-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="dosen-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <FormField
            label="NIDN"
            name="nidn"
            value={crud.form.nidn}
            onChange={crud.handleChange}
            error={crud.fieldErrors.nidn}
            placeholder="Contoh: 0612058901"
            required
          />
          <FormField
            label="Nama Lengkap & Gelar"
            name="nama"
            value={crud.form.nama}
            onChange={crud.handleChange}
            error={crud.fieldErrors.nama}
            placeholder="Contoh: Dr. Budi Santoso, M.Kom."
            required
          />
          <FormField
            label="Akun User (Role Dosen)"
            name="id_user"
            type="select"
            value={crud.form.id_user}
            onChange={crud.handleChange}
            error={crud.fieldErrors.id_user}
            hint="Pilih akun user dengan role dosen yang belum tertaut."
            required
            options={availableDosenUsers}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Data Dosen"
        message={`Hapus dosen "${crud.deleteTarget?.nama}"? Dosen yang masih mengampu kelas tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
