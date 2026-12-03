import { useCallback, useEffect, useState } from 'react';
import { useToast } from './useToast';
import { parseApiError } from '../utils/errorHandler';

/**
 * Hook reusable untuk halaman manajemen CRUD Admin:
 * menangani fetch list, loading, error, modal form, validasi 422, dan konfirmasi hapus.
 */
export function useCrudResource({
  service,
  entityLabel,
  idKey,
  initialForm,
  mapRowToForm,
  validate,
  afterSave,
}) {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await service.list();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      const parsed = parseApiError(err, `Gagal memuat data ${entityLabel}.`);
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [service, entityLabel]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  function openCreate() {
    setEditingItem(null);
    setForm(initialForm);
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(row) {
    setEditingItem(row);
    setForm(mapRowToForm ? mapRowToForm(row) : { ...initialForm, ...row });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setModalOpen(false);
    setEditingItem(null);
    setFieldErrors({});
    setFormError('');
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
    const clientErrors = validate ? validate(form, Boolean(editingItem)) : {};
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (editingItem) {
        await service.update(editingItem[idKey], form);
        toast.success(`Data ${entityLabel} berhasil diperbarui.`);
      } else {
        await service.create(form);
        toast.success(`Data ${entityLabel} berhasil ditambahkan.`);
      }
      setModalOpen(false);
      setEditingItem(null);
      await loadItems();
      if (afterSave) await afterSave();
    } catch (err) {
      const parsed = parseApiError(err, `Gagal menyimpan data ${entityLabel}.`);
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      toast.error(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await service.remove(deleteTarget[idKey]);
      toast.success(`Data ${entityLabel} berhasil dihapus.`);
      setDeleteTarget(null);
      await loadItems();
      if (afterSave) await afterSave();
    } catch (err) {
      const parsed = parseApiError(err, `Gagal menghapus data ${entityLabel}.`);
      toast.error(parsed.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return {
    items,
    loading,
    error,
    loadItems,
    modalOpen,
    editingItem,
    form,
    fieldErrors,
    formError,
    submitting,
    openCreate,
    openEdit,
    closeModal,
    handleChange,
    handleSubmit,
    deleteTarget,
    setDeleteTarget,
    deleting,
    handleConfirmDelete,
  };
}
