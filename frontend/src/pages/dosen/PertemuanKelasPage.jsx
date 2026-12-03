import { CheckSquare, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { FormField } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/layout/PageHeader';
import { useDosenClassSelection } from '../../hooks/useDosenClassSelection';
import { useToast } from '../../hooks/useToast';
import { dosenService } from '../../services/dosenService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDate } from '../../utils/formatters';
import { validatePositiveNumber, validateRequired } from '../../utils/validators';

export function PertemuanKelasPage() {
  const toast = useToast();
  const { classes, selectedClassId, setSelectedClassId, loadingClasses, classesError, reloadClasses } =
    useDosenClassSelection();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ pertemuan_ke: '1', tanggal: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPertemuan = useCallback(async (idKelas) => {
    if (!idKelas) return;
    setLoading(true);
    setError('');
    try {
      const res = await dosenService.getPertemuan(idKelas);
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat daftar pertemuan.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedClassId) loadPertemuan(selectedClassId);
  }, [selectedClassId, loadPertemuan]);

  function openCreateModal() {
    const nextNum =
      items.reduce((max, item) => Math.max(max, Number(item.pertemuan_ke) || 0), 0) + 1;
    setForm({
      pertemuan_ke: String(nextNum),
      tanggal: new Date().toISOString().slice(0, 10),
    });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  }

  function handleChange(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const errors = validateRequired(
      [
        { name: 'pertemuan_ke', label: 'Pertemuan ke-' },
        { name: 'tanggal', label: 'Tanggal' },
      ],
      form,
    );
    const numErr = validatePositiveNumber(form.pertemuan_ke, 'Nomor pertemuan');
    if (!errors.pertemuan_ke && numErr) errors.pertemuan_ke = numErr;
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await dosenService.createPertemuan(selectedClassId, form);
      toast.success(`Pertemuan ke-${form.pertemuan_ke} berhasil dibuat.`);
      setModalOpen(false);
      await loadPertemuan(selectedClassId);
    } catch (err) {
      const parsed = parseApiError(err, 'Gagal membuat pertemuan.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      toast.error(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dosenService.deletePertemuan(selectedClassId, deleteTarget.id_pertemuan);
      toast.success(`Pertemuan ke-${deleteTarget.pertemuan_ke} berhasil dihapus.`);
      setDeleteTarget(null);
      await loadPertemuan(selectedClassId);
    } catch (err) {
      toast.error(parseApiError(err, 'Gagal menghapus pertemuan.').message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'pertemuan_ke',
      label: 'Pertemuan Ke-',
      render: (r) => <strong>Pertemuan {r.pertemuan_ke}</strong>,
    },
    { key: 'tanggal', label: 'Tanggal', render: (r) => formatDate(r.tanggal) },
    {
      key: 'jumlah_tercatat',
      label: 'Absensi Tercatat',
      render: (r) => `${r.jumlah_tercatat ?? 0} mahasiswa`,
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (r) => (
        <div className="table-actions">
          <Link
            to={`/dosen/kelas/${selectedClassId}/absensi?pertemuan=${r.id_pertemuan}`}
            className="btn btn-secondary btn-sm"
          >
            <CheckSquare size={14} /> Input Absensi
          </Link>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => setDeleteTarget(r)}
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
        title="Pengelolaan Pertemuan"
        description="Buat dan kelola daftar pertemuan perkuliahan sebagai dasar pencatatan absensi (UC-D03)."
        actions={
          selectedClassId && (
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> Buat Pertemuan
            </button>
          )
        }
      />

      {classesError && <ErrorState message={classesError} onRetry={reloadClasses} />}

      {loadingClasses ? (
        <LoadingState message="Memuat daftar kelas..." />
      ) : classes.length === 0 ? (
        <div className="card">
          <EmptyState title="Belum Ada Kelas Diampu" description="Anda belum mengampu kelas apa pun." />
        </div>
      ) : (
        <>
          <div className="card mb-16">
            <div className="card-body">
              <label htmlFor="select-kelas-pertemuan" className="form-label">
                Pilih Kelas
              </label>
              <select
                id="select-kelas-pertemuan"
                className="form-control"
                style={{ maxWidth: 480 }}
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c.id_kelas} value={String(c.id_kelas)}>
                    {c.nama_kelas} — {c.nama_matakuliah}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <ErrorState message={error} onRetry={() => loadPertemuan(selectedClassId)} />}

          <DataTable
            columns={columns}
            data={items}
            rowKey="id_pertemuan"
            loading={loading}
            searchable={false}
            emptyTitle="Belum Ada Pertemuan"
            emptyDescription="Klik tombol 'Buat Pertemuan' untuk menambahkan pertemuan pertama."
          />
        </>
      )}

      <Modal
        open={modalOpen}
        title="Buat Pertemuan Baru"
        onClose={() => !submitting && setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
            >
              Batal
            </button>
            <button
              type="submit"
              form="pertemuan-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Pertemuan'}
            </button>
          </>
        }
      >
        <form id="pertemuan-form" onSubmit={handleSubmit} noValidate>
          {formError && <div className="alert alert-danger">{formError}</div>}
          <FormField
            label="Pertemuan Ke-"
            name="pertemuan_ke"
            type="number"
            min="1"
            value={form.pertemuan_ke}
            onChange={handleChange}
            error={fieldErrors.pertemuan_ke}
            required
          />
          <FormField
            label="Tanggal Pertemuan"
            name="tanggal"
            type="date"
            value={form.tanggal}
            onChange={handleChange}
            error={fieldErrors.tanggal}
            required
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pertemuan"
        message={`Hapus Pertemuan ke-${deleteTarget?.pertemuan_ke}? Catatan absensi pada pertemuan ini juga akan terhapus.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
