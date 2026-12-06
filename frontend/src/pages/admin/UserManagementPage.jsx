import { Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { ROLE_LABELS } from '../../config/navigation';
import { useCrudResource } from '../../hooks/useCrudResource';
import { adminService } from '../../services/adminService';
import { validateRequired } from '../../utils/validators';

const INITIAL_FORM = {
  username: '',
  role: 'mahasiswa',
  password: '',
};

const ROLE_BADGE = {
  admin: 'info',
  dosen: 'gold',
  mahasiswa: 'sage',
};

export function UserManagementPage() {
  const [roleFilter, setRoleFilter] = useState('');

  const crud = useCrudResource({
    service: adminService.users,
    entityLabel: 'user',
    idKey: 'id_user',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      username: row.username,
      role: row.role,
      password: '',
    }),
    validate: (form, isEdit) => {
      const req = [
        { name: 'username', label: 'Username' },
        { name: 'role', label: 'Role' },
      ];
      if (!isEdit) req.push({ name: 'password', label: 'Password' });
      return validateRequired(req, form);
    },
  });

  const filteredItems = useMemo(() => {
    if (!roleFilter) return crud.items;
    return crud.items.filter((u) => u.role === roleFilter);
  }, [crud.items, roleFilter]);

  const counts = useMemo(() => {
    return crud.items.reduce(
      (acc, u) => {
        if (u.role === 'admin') acc.admin += 1;
        else if (u.role === 'dosen') acc.dosen += 1;
        else if (u.role === 'mahasiswa') acc.mahasiswa += 1;
        return acc;
      },
      { admin: 0, dosen: 0, mahasiswa: 0 },
    );
  }, [crud.items]);

  const columns = [
    {
      key: 'username',
      label: 'Username',
      render: (r) => <span className="code-tag">@{r.username}</span>,
    },
    {
      key: 'role',
      label: 'Role',
      render: (r) => (
        <StatusBadge variant={ROLE_BADGE[r.role] || 'neutral'}>
          {ROLE_LABELS[r.role] || r.role}
        </StatusBadge>
      ),
    },
    {
      key: 'linked_name',
      label: 'Terhubung Dengan',
      render: (r) =>
        r.linked_name ? (
          <strong>{r.linked_name}</strong>
        ) : (
          <StatusBadge variant="neutral">Belum ditautkan</StatusBadge>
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
        title="Manajemen User"
        description="Kelola akun pengguna sistem akademik beserta peran akses (Admin, Dosen, Mahasiswa)."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Tambah User
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan akun pengguna">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Akun</span>
            <span className="summary-strip-value">{crud.items.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Admin</span>
            <span className="summary-strip-value">{counts.admin}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Dosen</span>
            <span className="summary-strip-value">{counts.dosen}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Mahasiswa</span>
            <span className="summary-strip-value">{counts.mahasiswa}</span>
          </div>
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_user"
        loading={crud.loading}
        searchPlaceholder="Cari username atau nama..."
        searchKeys={['username', 'role', 'linked_name']}
        toolbarExtra={
          <>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 165 }}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter role"
            >
              <option value="">Semua Role</option>
              <option value="admin">Administrator</option>
              <option value="dosen">Dosen</option>
              <option value="mahasiswa">Mahasiswa</option>
            </select>
            {roleFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRoleFilter('')}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </>
        }
      />

      <Modal
        open={crud.modalOpen}
        title={crud.editingItem ? 'Ubah User' : 'Tambah User Baru'}
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="user-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <FormField
            label="Username"
            name="username"
            value={crud.form.username}
            onChange={crud.handleChange}
            error={crud.fieldErrors.username}
            placeholder="Contoh: 672024045 atau admin"
            required
          />
          <FormField
            label="Role"
            name="role"
            type="select"
            value={crud.form.role}
            onChange={crud.handleChange}
            error={crud.fieldErrors.role}
            required
            options={[
              { value: 'admin', label: 'Administrator' },
              { value: 'dosen', label: 'Dosen' },
              { value: 'mahasiswa', label: 'Mahasiswa' },
            ]}
          />
          <FormField
            label={crud.editingItem ? 'Password Baru (Opsional)' : 'Password'}
            name="password"
            type="password"
            value={crud.form.password}
            onChange={crud.handleChange}
            error={crud.fieldErrors.password}
            placeholder={crud.editingItem ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}
            required={!crud.editingItem}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Akun User"
        message={`Hapus akun "${crud.deleteTarget?.username}"? Akun yang masih terhubung ke data mahasiswa atau dosen tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
