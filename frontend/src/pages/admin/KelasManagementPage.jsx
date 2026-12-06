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
import { HARI_OPTIONS, formatTimeRange } from '../../utils/formatters';
import { validatePositiveNumber, validateRequired } from '../../utils/validators';

const INITIAL_FORM = {
  id_matakuliah: '',
  id_dosen: '',
  id_periode: '',
  nama_kelas: '',
  hari: 'Senin',
  jam_mulai: '08:00',
  jam_selesai: '10:30',
  ruangan: '',
  kuota: '35',
};

export function KelasManagementPage() {
  const [mkList, setMkList] = useState([]);
  const [dosenList, setDosenList] = useState([]);
  const [periodeList, setPeriodeList] = useState([]);
  const [periodeFilter, setPeriodeFilter] = useState('');
  const [hariFilter, setHariFilter] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      adminService.mataKuliah.list(),
      adminService.dosen.list(),
      adminService.periode.list(),
    ])
      .then(([mks, dosens, periodes]) => {
        if (!active) return;
        setMkList(Array.isArray(mks) ? mks : []);
        setDosenList(Array.isArray(dosens) ? dosens : []);
        setPeriodeList(Array.isArray(periodes) ? periodes : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const crud = useCrudResource({
    service: adminService.kelas,
    entityLabel: 'kelas',
    idKey: 'id_kelas',
    initialForm: INITIAL_FORM,
    mapRowToForm: (row) => ({
      id_matakuliah: String(row.id_matakuliah),
      id_dosen: String(row.id_dosen),
      id_periode: String(row.id_periode),
      nama_kelas: row.nama_kelas,
      hari: row.hari,
      jam_mulai: String(row.jam_mulai).slice(0, 5),
      jam_selesai: String(row.jam_selesai).slice(0, 5),
      ruangan: row.ruangan,
      kuota: String(row.kuota),
    }),
    validate: (form) => {
      const errors = validateRequired(
        [
          { name: 'id_matakuliah', label: 'Mata Kuliah' },
          { name: 'id_dosen', label: 'Dosen Pengampu' },
          { name: 'id_periode', label: 'Periode' },
          { name: 'nama_kelas', label: 'Nama Kelas' },
          { name: 'hari', label: 'Hari' },
          { name: 'jam_mulai', label: 'Jam Mulai' },
          { name: 'jam_selesai', label: 'Jam Selesai' },
          { name: 'ruangan', label: 'Ruangan' },
          { name: 'kuota', label: 'Kuota' },
        ],
        form,
      );
      const kuotaErr = validatePositiveNumber(form.kuota, 'Kuota');
      if (!errors.kuota && kuotaErr) errors.kuota = kuotaErr;
      if (!errors.jam_mulai && !errors.jam_selesai && form.jam_selesai <= form.jam_mulai) {
        errors.jam_selesai = 'Jam selesai harus setelah jam mulai.';
      }
      return errors;
    },
  });

  const filteredItems = useMemo(() => {
    return crud.items.filter((k) => {
      if (periodeFilter && String(k.id_periode) !== periodeFilter) return false;
      if (hariFilter && k.hari !== hariFilter) return false;
      return true;
    });
  }, [crud.items, periodeFilter, hariFilter]);

  const occupancySummary = useMemo(() => {
    const terisi = filteredItems.reduce((sum, k) => sum + Number(k.jumlah_terisi || 0), 0);
    const kuota = filteredItems.reduce((sum, k) => sum + Number(k.kuota || 0), 0);
    return { terisi, kuota };
  }, [filteredItems]);

  const hasFilter = Boolean(periodeFilter || hariFilter);

  const columns = [
    {
      key: 'nama_kelas',
      label: 'Kelas',
      render: (r) => <span className="code-tag">{r.nama_kelas}</span>,
    },
    {
      key: 'nama_matakuliah',
      label: 'Mata Kuliah',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.nama_matakuliah}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>
            {r.kode_matakuliah} · {r.sks} SKS
          </div>
        </div>
      ),
    },
    { key: 'nama_dosen', label: 'Dosen Pengampu' },
    {
      key: 'jadwal',
      label: 'Jadwal & Ruang',
      render: (r) => (
        <div>
          <div className="tabular-nums">
            <strong>{r.hari}</strong>, {formatTimeRange(r.jam_mulai, r.jam_selesai)}
          </div>
          <div className="text-muted" style={{ fontSize: 12 }}>
            Ruang {r.ruangan}
          </div>
        </div>
      ),
    },
    {
      key: 'periode',
      label: 'Periode',
      render: (r) => (
        <div className="flex-row" style={{ gap: 6 }}>
          <span>
            {r.tahun_ajaran} ({r.semester})
          </span>
          {r.periode_aktif && <StatusBadge variant="success">Aktif</StatusBadge>}
        </div>
      ),
    },
    {
      key: 'kuota',
      label: 'Terisi / Kuota',
      render: (r) => {
        const terisi = Number(r.jumlah_terisi ?? 0);
        const kuota = Number(r.kuota || 0);
        const pct = kuota > 0 ? Math.min(100, Math.round((terisi / kuota) * 100)) : 0;
        const isFull = kuota > 0 && terisi >= kuota;

        return (
          <div style={{ minWidth: 112 }}>
            <div className="flex-between" style={{ fontSize: 12, marginBottom: 4 }}>
              <span className="tabular-nums" style={{ fontWeight: 600 }}>
                {terisi}/{kuota}
              </span>
              <span className="text-muted tabular-nums">{isFull ? 'Penuh' : `${pct}%`}</span>
            </div>
            <div className="meter-track">
              <div
                className={`meter-fill ${isFull ? 'meter-fill-accent' : pct >= 75 ? 'meter-fill-gold' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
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
        title="Manajemen Kelas"
        description="Buka dan atur kelas perkuliahan, dosen pengampu, jadwal, ruangan, dan kapasitas kuota."
        actions={
          <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
            <Plus size={16} /> Buka Kelas
          </button>
        }
      />

      {!crud.loading && !crud.error && (
        <div className="summary-strip" aria-label="Ringkasan kelas">
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Kelas</span>
            <span className="summary-strip-value">{filteredItems.length}</span>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Total Peserta / Kuota</span>
            <span className="summary-strip-value">
              {occupancySummary.terisi} / {occupancySummary.kuota}
            </span>
          </div>
        </div>
      )}

      {crud.error && <ErrorState message={crud.error} onRetry={crud.loadItems} />}

      <DataTable
        columns={columns}
        data={filteredItems}
        rowKey="id_kelas"
        loading={crud.loading}
        searchPlaceholder="Cari nama kelas, mata kuliah, dosen, atau ruangan..."
        searchKeys={['nama_kelas', 'nama_matakuliah', 'kode_matakuliah', 'nama_dosen', 'ruangan']}
        toolbarExtra={
          <>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 200 }}
              value={periodeFilter}
              onChange={(e) => setPeriodeFilter(e.target.value)}
              aria-label="Filter periode"
            >
              <option value="">Semua Periode</option>
              {periodeList.map((p) => (
                <option key={p.id_periode} value={String(p.id_periode)}>
                  {p.tahun_ajaran} — {p.semester}
                </option>
              ))}
            </select>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 140 }}
              value={hariFilter}
              onChange={(e) => setHariFilter(e.target.value)}
              aria-label="Filter hari"
            >
              <option value="">Semua Hari</option>
              {HARI_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
            {hasFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setPeriodeFilter('');
                  setHariFilter('');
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
        title={crud.editingItem ? 'Ubah Data Kelas' : 'Buka Kelas Baru'}
        size="lg"
        onClose={crud.closeModal}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={crud.closeModal}>
              Batal
            </button>
            <button
              type="submit"
              form="kelas-form"
              className="btn btn-primary"
              disabled={crud.submitting}
            >
              {crud.submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="kelas-form" onSubmit={crud.handleSubmit} noValidate>
          {crud.formError && <div className="alert alert-danger">{crud.formError}</div>}
          <div className="grid-2">
            <FormField
              label="Periode Akademik"
              name="id_periode"
              type="select"
              value={crud.form.id_periode}
              onChange={crud.handleChange}
              error={crud.fieldErrors.id_periode}
              required
              options={periodeList.map((p) => ({
                value: String(p.id_periode),
                label: `${p.tahun_ajaran} (${p.semester})${p.status_aktif ? ' - Aktif' : ''}`,
              }))}
            />
            <FormField
              label="Nama Kelas"
              name="nama_kelas"
              value={crud.form.nama_kelas}
              onChange={crud.handleChange}
              error={crud.fieldErrors.nama_kelas}
              placeholder="Contoh: PBP-A"
              required
            />
          </div>

          <div className="grid-2">
            <FormField
              label="Mata Kuliah"
              name="id_matakuliah"
              type="select"
              value={crud.form.id_matakuliah}
              onChange={crud.handleChange}
              error={crud.fieldErrors.id_matakuliah}
              required
              options={mkList.map((m) => ({
                value: String(m.id_matakuliah),
                label: `${m.kode_matakuliah} — ${m.nama_matakuliah} (${m.sks} SKS)`,
              }))}
            />
            <FormField
              label="Dosen Pengampu"
              name="id_dosen"
              type="select"
              value={crud.form.id_dosen}
              onChange={crud.handleChange}
              error={crud.fieldErrors.id_dosen}
              required
              options={dosenList.map((d) => ({
                value: String(d.id_dosen),
                label: `${d.nidn} — ${d.nama}`,
              }))}
            />
          </div>

          <div className="grid-3">
            <FormField
              label="Hari"
              name="hari"
              type="select"
              value={crud.form.hari}
              onChange={crud.handleChange}
              error={crud.fieldErrors.hari}
              required
              options={HARI_OPTIONS.map((h) => ({ value: h, label: h }))}
            />
            <FormField
              label="Jam Mulai"
              name="jam_mulai"
              type="time"
              value={crud.form.jam_mulai}
              onChange={crud.handleChange}
              error={crud.fieldErrors.jam_mulai}
              required
            />
            <FormField
              label="Jam Selesai"
              name="jam_selesai"
              type="time"
              value={crud.form.jam_selesai}
              onChange={crud.handleChange}
              error={crud.fieldErrors.jam_selesai}
              required
            />
          </div>

          <div className="grid-2">
            <FormField
              label="Ruangan"
              name="ruangan"
              value={crud.form.ruangan}
              onChange={crud.handleChange}
              error={crud.fieldErrors.ruangan}
              placeholder="Contoh: FTI-301"
              required
            />
            <FormField
              label="Kuota Kelas"
              name="kuota"
              type="number"
              min="1"
              value={crud.form.kuota}
              onChange={crud.handleChange}
              error={crud.fieldErrors.kuota}
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(crud.deleteTarget)}
        title="Hapus Kelas"
        message={`Hapus kelas "${crud.deleteTarget?.nama_kelas}"? Kelas yang sudah memiliki peserta KRS tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={crud.deleting}
        onConfirm={crud.handleConfirmDelete}
        onClose={() => crud.setDeleteTarget(null)}
      />
    </div>
  );
}
