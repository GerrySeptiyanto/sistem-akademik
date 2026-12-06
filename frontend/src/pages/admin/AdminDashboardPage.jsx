import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  ClipboardList,
  GraduationCap,
  Scale,
  School,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/layout/PageHeader';
import { adminService } from '../../services/adminService';
import { parseApiError } from '../../utils/errorHandler';
import { HARI_OPTIONS, formatDateTime, formatTimeRange } from '../../utils/formatters';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [prodiList, setProdiList] = useState([]);
  const [kelasList, setKelasList] = useState([]);
  const [fakultasList, setFakultasList] = useState([]);
  const [userList, setUserList] = useState([]);
  const [chartTab, setChartTab] = useState('prodi');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAll = useCallback(async () => {
    const dashboardRes = await adminService.getDashboard();
    const [prodiRes, kelasRes, fakultasRes, usersRes] = await Promise.allSettled([
      adminService.prodi.list(),
      adminService.kelas.list(),
      adminService.fakultas.list(),
      adminService.users.list(),
    ]);

    return {
      dashboardRes,
      prodi: prodiRes.status === 'fulfilled' && Array.isArray(prodiRes.value) ? prodiRes.value : [],
      kelas: kelasRes.status === 'fulfilled' && Array.isArray(kelasRes.value) ? kelasRes.value : [],
      fakultas:
        fakultasRes.status === 'fulfilled' && Array.isArray(fakultasRes.value)
          ? fakultasRes.value
          : [],
      users: usersRes.status === 'fulfilled' && Array.isArray(usersRes.value) ? usersRes.value : [],
    };
  }, []);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchAll();
      setData(result.dashboardRes);
      setProdiList(result.prodi);
      setKelasList(result.kelas);
      setFakultasList(result.fakultas);
      setUserList(result.users);
    } catch (err) {
      setError(parseApiError(err, 'Gagal memuat dashboard admin.').message);
    } finally {
      setLoading(false);
    }
  }, [fetchAll]);

  useEffect(() => {
    let active = true;
    fetchAll()
      .then((result) => {
        if (!active) return;
        setData(result.dashboardRes);
        setProdiList(result.prodi);
        setKelasList(result.kelas);
        setFakultasList(result.fakultas);
        setUserList(result.users);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(parseApiError(err, 'Gagal memuat dashboard admin.').message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const stats = data?.stats || {};
  const activePeriode = data?.activePeriode;
  const krsStatus = data?.krsStatus;
  const recentKelas = useMemo(() => data?.recentKelas || [], [data]);

  const activeKelas = useMemo(() => {
    if (kelasList.length === 0) return recentKelas;
    if (!activePeriode) return kelasList;
    return kelasList.filter((k) => Number(k.id_periode) === Number(activePeriode.id_periode));
  }, [kelasList, recentKelas, activePeriode]);

  const prodiChartData = useMemo(() => {
    const sorted = [...prodiList].sort(
      (a, b) => Number(b.jumlah_mahasiswa || 0) - Number(a.jumlah_mahasiswa || 0),
    );
    const maxMhs = Math.max(1, ...sorted.map((p) => Number(p.jumlah_mahasiswa || 0)));
    const maxMk = Math.max(1, ...sorted.map((p) => Number(p.jumlah_matakuliah || 0)));
    return { items: sorted, maxMhs, maxMk };
  }, [prodiList]);

  const scheduleSummary = useMemo(() => {
    const byDay = HARI_OPTIONS.map((hari) => ({
      hari,
      short: hari.slice(0, 3),
      count: activeKelas.filter((k) => k.hari === hari).length,
    }));
    const maxDayCount = Math.max(1, ...byDay.map((d) => d.count));
    const totalKuota = activeKelas.reduce((sum, k) => sum + Number(k.kuota || 0), 0);
    const totalTerisi = activeKelas.reduce((sum, k) => sum + Number(k.jumlah_terisi || 0), 0);
    const occupancyPct = totalKuota > 0 ? Math.round((totalTerisi / totalKuota) * 100) : 0;
    return { byDay, maxDayCount, totalKuota, totalTerisi, occupancyPct };
  }, [activeKelas]);

  const userBreakdown = useMemo(() => {
    const adminCount = userList.filter((u) => u.role === 'admin').length;
    const dosenCount = userList.filter((u) => u.role === 'dosen').length;
    const mhsCount = userList.filter((u) => u.role === 'mahasiswa').length;
    return { adminCount, dosenCount, mhsCount };
  }, [userList]);

  if (loading) return <LoadingState message="Memuat ringkasan sistem akademik..." />;
  if (error) return <ErrorState message={error} onRetry={handleRetry} />;

  const totalFakultas = stats.totalFakultas ?? fakultasList.length;
  const totalProdi = stats.totalProdi ?? prodiList.length;
  const totalMahasiswa = stats.totalMahasiswa ?? 0;
  const totalDosen = stats.totalDosen ?? 0;
  const totalMataKuliah = stats.totalMataKuliah ?? 0;
  const totalKelasAktif = stats.totalKelasAktif ?? activeKelas.length;
  const totalUsers = stats.totalUsers ?? userList.length;

  const quickLinks = [
    {
      label: 'Mahasiswa',
      count: `${totalMahasiswa} terdaftar`,
      to: '/admin/mahasiswa',
      icon: GraduationCap,
    },
    { label: 'Dosen', count: `${totalDosen} pengampu`, to: '/admin/dosen', icon: UserCheck },
    { label: 'Program Studi', count: `${totalProdi} prodi`, to: '/admin/prodi', icon: School },
    { label: 'Fakultas', count: `${totalFakultas} fakultas`, to: '/admin/fakultas', icon: Building2 },
    { label: 'Mata Kuliah', count: `${totalMataKuliah} matkul`, to: '/admin/mata-kuliah', icon: BookOpen },
    { label: 'Manajemen Kelas', count: `${totalKelasAktif} aktif`, to: '/admin/kelas', icon: ClipboardList },
    { label: 'Manajemen User', count: `${totalUsers} akun`, to: '/admin/users', icon: Users },
    { label: 'Skala Nilai', count: 'Konversi huruf', to: '/admin/skala-nilai', icon: Scale },
  ];

  const displayedKelas = recentKelas.length > 0 ? recentKelas : activeKelas.slice(0, 5);

  return (
    <div>
      <PageHeader
        title="Dashboard Administrasi Akademik"
        description="Pusat ringkasan data master, kapasitas perkuliahan periode aktif, dan pengendalian jadwal KRS."
        actions={
          <div className="flex-row">
            <Link to="/admin/kelas" className="btn btn-secondary btn-sm">
              <ClipboardList size={15} /> Kelola Kelas
            </Link>
            <Link to="/admin/jadwal-krs" className="btn btn-primary btn-sm">
              <CalendarClock size={15} /> Atur Jadwal KRS
            </Link>
          </div>
        }
      />

      {/* Ringkasan KPI Utama */}
      <div className="grid-stats">
        <StatCard
          label="Mahasiswa"
          value={totalMahasiswa}
          helper="Civitas terdaftar"
          icon={GraduationCap}
          tone="primary"
          to="/admin/mahasiswa"
        />
        <StatCard
          label="Dosen Pengampu"
          value={totalDosen}
          helper="Tenaga pengajar aktif"
          icon={UserCheck}
          tone="sage"
          to="/admin/dosen"
        />
        <StatCard
          label="Program Studi"
          value={totalProdi}
          helper={`${totalFakultas} Fakultas induk`}
          icon={School}
          tone="gold"
          to="/admin/prodi"
        />
        <StatCard
          label="Mata Kuliah"
          value={totalMataKuliah}
          helper="Kurikulum terdaftar"
          icon={BookOpen}
          tone="primary"
          to="/admin/mata-kuliah"
        />
        <StatCard
          label="Kelas Periode Aktif"
          value={totalKelasAktif}
          helper={`${scheduleSummary.occupancyPct}% kuota terisi`}
          icon={ClipboardList}
          tone="accent"
          to="/admin/kelas"
        />
        <StatCard
          label="Akun Pengguna"
          value={totalUsers}
          helper="Admin, dosen & mahasiswa"
          icon={Users}
          tone="sage"
          to="/admin/users"
        />
      </div>

      {/* Komposisi Golden Ratio (61.8% : 38.2%) */}
      <div className="golden-grid">
        {/* Area Informasi Utama (61.8%) */}
        <div className="golden-column-primary">
          {/* Visualisasi Data Akademik */}
          <section className="card" aria-label="Visualisasi Data Akademik">
            <div className="card-header">
              <div className="card-header-stack">
                <h2 className="card-title">Distribusi & Kapasitas Akademik</h2>
                <p className="card-subtitle">
                  {chartTab === 'prodi'
                    ? 'Perbandingan jumlah mahasiswa dan mata kuliah pada tiap program studi.'
                    : 'Sebaran jadwal kelas per hari dan keterisian kuota periode aktif.'}
                </p>
              </div>
              <div className="chart-tabs" role="tablist" aria-label="Pilih visualisasi">
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartTab === 'prodi'}
                  className={`chart-tab ${chartTab === 'prodi' ? 'active' : ''}`}
                  onClick={() => setChartTab('prodi')}
                >
                  Program Studi
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartTab === 'jadwal'}
                  className={`chart-tab ${chartTab === 'jadwal' ? 'active' : ''}`}
                  onClick={() => setChartTab('jadwal')}
                >
                  Jadwal Kelas
                </button>
              </div>
            </div>

            <div className="card-body">
              {chartTab === 'prodi' ? (
                prodiChartData.items.length === 0 ? (
                  <p className="text-muted" style={{ marginBottom: 0 }}>
                    Data program studi belum tersedia untuk ditampilkan.
                  </p>
                ) : (
                  <div>
                    <div className="chart-legend mb-16">
                      <span className="chart-legend-item">
                        <span
                          className="chart-legend-swatch"
                          style={{ backgroundColor: 'var(--color-primary)' }}
                        />
                        Mahasiswa
                      </span>
                      <span className="chart-legend-item">
                        <span
                          className="chart-legend-swatch"
                          style={{ backgroundColor: 'var(--color-highlight)' }}
                        />
                        Mata Kuliah
                      </span>
                    </div>

                    <div className="prodi-bar-list">
                      {prodiChartData.items.map((prodi) => {
                        const mhsCount = Number(prodi.jumlah_mahasiswa || 0);
                        const mkCount = Number(prodi.jumlah_matakuliah || 0);
                        const mhsWidth = mhsCount > 0 ? Math.max(6, (mhsCount / prodiChartData.maxMhs) * 100) : 0;
                        const mkWidth = mkCount > 0 ? Math.max(6, (mkCount / prodiChartData.maxMk) * 100) : 0;

                        return (
                          <div key={prodi.id_prodi} className="prodi-bar-row">
                            <div className="prodi-bar-head">
                              <div>
                                <span style={{ fontWeight: 600 }}>{prodi.nama_prodi}</span>{' '}
                                <span className="code-tag" style={{ marginLeft: 4 }}>
                                  {prodi.kode_prodi}
                                </span>
                              </div>
                              <span className="text-muted" style={{ fontSize: 12 }}>
                                {prodi.nama_fakultas || '-'}
                              </span>
                            </div>

                            <div className="prodi-bar-tracks">
                              <div className="prodi-bar-line">
                                <div className="prodi-bar-track" aria-label={`${mhsCount} mahasiswa`}>
                                  <div
                                    className="prodi-bar-fill"
                                    style={{
                                      width: `${mhsWidth}%`,
                                      backgroundColor: 'var(--color-primary)',
                                    }}
                                  />
                                </div>
                                <span
                                  className="tabular-nums"
                                  style={{ fontSize: 12, fontWeight: 600, minWidth: 82, textAlign: 'right' }}
                                >
                                  {mhsCount} Mhs
                                </span>
                              </div>

                              <div className="prodi-bar-line">
                                <div className="prodi-bar-track" aria-label={`${mkCount} mata kuliah`}>
                                  <div
                                    className="prodi-bar-fill"
                                    style={{
                                      width: `${mkWidth}%`,
                                      backgroundColor: 'var(--color-highlight)',
                                    }}
                                  />
                                </div>
                                <span
                                  className="tabular-nums text-secondary"
                                  style={{ fontSize: 12, minWidth: 82, textAlign: 'right' }}
                                >
                                  {mkCount} Matkul
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )
              ) : (
                <div>
                  <div className="flex-between mb-16">
                    <div>
                      <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>
                        Total Okupansi Kursi Periode Aktif
                      </div>
                      <div style={{ fontSize: 17, fontWeight: 700 }} className="tabular-nums">
                        {scheduleSummary.totalTerisi} / {scheduleSummary.totalKuota} Kursi ({scheduleSummary.occupancyPct}%)
                      </div>
                    </div>
                    <StatusBadge variant={scheduleSummary.occupancyPct >= 85 ? 'accent' : 'success'}>
                      {activeKelas.length} Kelas Terjadwal
                    </StatusBadge>
                  </div>

                  <div className="meter-track mb-20">
                    <div
                      className={`meter-fill ${scheduleSummary.occupancyPct >= 85 ? 'meter-fill-accent' : ''}`}
                      style={{ width: `${Math.min(100, scheduleSummary.occupancyPct)}%` }}
                    />
                  </div>

                  <div className="day-chart" aria-label="Sebaran kelas per hari">
                    {scheduleSummary.byDay.map((d) => {
                      const heightPct =
                        d.count > 0 ? Math.max(14, Math.round((d.count / scheduleSummary.maxDayCount) * 100)) : 0;
                      const isPeak = d.count > 0 && d.count === scheduleSummary.maxDayCount;
                      return (
                        <div key={d.hari} className="day-chart-col">
                          <span className="day-chart-count">{d.count}</span>
                          <div className="day-chart-bar-wrap" title={`${d.hari}: ${d.count} kelas`}>
                            {d.count > 0 && (
                              <div
                                className="day-chart-bar"
                                style={{
                                  height: `${heightPct}%`,
                                  backgroundColor: isPeak ? 'var(--color-accent)' : 'var(--color-primary)',
                                }}
                              />
                            )}
                          </div>
                          <span className="day-chart-label">{d.short}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Kelas Terbaru / Dibuka pada Periode Aktif */}
          <section className="card" aria-label="Daftar Kelas Periode Aktif">
            <div className="card-header">
              <div className="card-header-stack">
                <h2 className="card-title">Kelas Dibuka (Periode Aktif)</h2>
                <p className="card-subtitle">
                  Ringkasan kelas terbaru dan tingkat keterisian kuota peserta.
                </p>
              </div>
              <Link to="/admin/kelas" className="btn btn-secondary btn-sm">
                Lihat Semua <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Mata Kuliah</th>
                    <th>Dosen</th>
                    <th>Jadwal & Ruang</th>
                    <th>Keterisian</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedKelas.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted" style={{ padding: '28px 16px' }}>
                        Belum ada kelas pada periode aktif.
                      </td>
                    </tr>
                  ) : (
                    displayedKelas.map((k) => {
                      const terisi = Number(k.jumlah_terisi || 0);
                      const kuota = Number(k.kuota || 0);
                      const pct = kuota > 0 ? Math.min(100, Math.round((terisi / kuota) * 100)) : 0;
                      const isFull = kuota > 0 && terisi >= kuota;

                      return (
                        <tr key={k.id_kelas}>
                          <td>
                            <span style={{ fontWeight: 600 }}>{k.nama_kelas}</span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{k.nama_matakuliah}</div>
                            <div className="text-muted" style={{ fontSize: 12 }}>
                              {k.kode_matakuliah} · {k.sks} SKS
                            </div>
                          </td>
                          <td className="text-secondary">{k.nama_dosen || '-'}</td>
                          <td>
                            <div>
                              {k.hari}, {formatTimeRange(k.jam_mulai, k.jam_selesai)}
                            </div>
                            <div className="text-muted" style={{ fontSize: 12 }}>
                              Ruang {k.ruangan}
                            </div>
                          </td>
                          <td style={{ minWidth: 120 }}>
                            <div className="flex-between" style={{ fontSize: 12, marginBottom: 4 }}>
                              <span className="tabular-nums" style={{ fontWeight: 600 }}>
                                {terisi}/{kuota}
                              </span>
                              <span className="text-muted tabular-nums">
                                {isFull ? 'Penuh' : `${pct}%`}
                              </span>
                            </div>
                            <div className="meter-track">
                              <div
                                className={`meter-fill ${isFull ? 'meter-fill-accent' : pct >= 75 ? 'meter-fill-gold' : ''}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Panel Pendukung (38.2%) */}
        <aside className="golden-column-secondary">
          {/* Status Periode Akademik & Jendela KRS */}
          <section className="card" aria-label="Periode Akademik dan Jadwal KRS">
            <div className="card-header">
              <div className="card-header-stack">
                <h2 className="card-title">Periode Akademik & KRS</h2>
                <p className="card-subtitle">Status jendela pengisian KRS</p>
              </div>
              <StatusBadge variant={krsStatus?.open ? 'success' : 'warning'}>
                {krsStatus?.open ? 'KRS Dibuka' : 'KRS Ditutup'}
              </StatusBadge>
            </div>
            <div className="card-body">
              {activePeriode ? (
                <>
                  <div className="info-grid mb-16">
                    <div className="info-item">
                      <div className="info-item-label">Tahun Ajaran</div>
                      <div className="info-item-value">
                        {activePeriode.tahun_ajaran} ({activePeriode.semester})
                      </div>
                    </div>
                    <div className="info-item">
                      <div className="info-item-label">Batas Maksimal SKS</div>
                      <div className="info-item-value tabular-nums">{activePeriode.max_sks} SKS</div>
                    </div>
                    <div className="info-item">
                      <div className="info-item-label">KRS Dibuka</div>
                      <div className="info-item-value">{formatDateTime(activePeriode.krs_buka)}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-item-label">KRS Ditutup</div>
                      <div className="info-item-value">{formatDateTime(activePeriode.krs_tutup)}</div>
                    </div>
                  </div>
                  {krsStatus?.reason && (
                    <p className="text-secondary" style={{ fontSize: 12.5, marginBottom: 14 }}>
                      {krsStatus.reason}
                    </p>
                  )}
                  <div className="flex-row">
                    <Link to="/admin/jadwal-krs" className="btn btn-primary btn-sm">
                      <CalendarClock size={14} /> Ubah Jadwal KRS
                    </Link>
                    <Link to="/admin/periode" className="btn btn-secondary btn-sm">
                      <Calendar size={14} /> Kelola Periode
                    </Link>
                  </div>
                </>
              ) : (
                <div>
                  <p className="text-muted" style={{ marginBottom: 12 }}>
                    Belum ada periode akademik yang diaktifkan.
                  </p>
                  <Link to="/admin/periode" className="btn btn-primary btn-sm">
                    Aktifkan Periode
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Informasi Aktivitas & Status Terkini */}
          <section className="card" aria-label="Informasi Aktivitas Terbaru">
            <div className="card-header">
              <div className="card-header-stack">
                <h2 className="card-title">Ringkasan Aktivitas Sistem</h2>
                <p className="card-subtitle">Status operasional terkini berdasarkan data aktif</p>
              </div>
            </div>
            <div className="card-body">
              <div className="activity-list">
                <div className="activity-item">
                  <div className="flex-row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <span className="activity-dot" aria-hidden="true" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>
                        {activePeriode
                          ? `Periode ${activePeriode.tahun_ajaran} (${activePeriode.semester}) Aktif`
                          : 'Belum Ada Periode Aktif'}
                      </div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {krsStatus?.open
                          ? 'Pengisian dan pembatalan KRS mahasiswa sedang berlangsung.'
                          : krsStatus?.reason || 'Pengisian KRS belum aktif.'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="activity-item">
                  <div className="flex-row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <span className="activity-dot activity-dot-gold" aria-hidden="true" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>
                        {totalKelasAktif} Kelas Dibuka · {scheduleSummary.totalTerisi} Kursi Terisi
                      </div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        Total kapasitas {scheduleSummary.totalKuota} kursi ({scheduleSummary.occupancyPct}% terisi).
                      </div>
                    </div>
                  </div>
                </div>

                {displayedKelas[0] && (
                  <div className="activity-item">
                    <div className="flex-row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                      <span className="activity-dot activity-dot-accent" aria-hidden="true" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          Kelas {displayedKelas[0].nama_kelas} — {displayedKelas[0].nama_matakuliah}
                        </div>
                        <div className="text-muted" style={{ fontSize: 12 }}>
                          Diampu oleh {displayedKelas[0].nama_dosen} ({displayedKelas[0].hari},{' '}
                          {formatTimeRange(displayedKelas[0].jam_mulai, displayedKelas[0].jam_selesai)})
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {userList.length > 0 && (
                  <div className="activity-item">
                    <div className="flex-row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                      <span className="activity-dot" aria-hidden="true" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          Komposisi Akun: {userBreakdown.mhsCount} Mahasiswa, {userBreakdown.dosenCount} Dosen,{' '}
                          {userBreakdown.adminCount} Admin
                        </div>
                        <div className="text-muted" style={{ fontSize: 12 }}>
                          Rasio mahasiswa terhadap dosen sekitar{' '}
                          {totalDosen > 0 ? `${Math.round(totalMahasiswa / totalDosen)} : 1` : '-'}.
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Akses Cepat Data Master */}
          <section className="card" aria-label="Akses Cepat Pengelolaan Data">
            <div className="card-header">
              <div className="card-header-stack">
                <h2 className="card-title">Akses Cepat Data Master</h2>
                <p className="card-subtitle">Navigasi langsung ke modul pengelolaan Admin</p>
              </div>
            </div>
            <div className="card-body">
              <div className="quick-access-grid">
                {quickLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.to} to={item.to} className="quick-access-item">
                      <div className="quick-access-left">
                        <div className="quick-access-icon" aria-hidden="true">
                          <Icon size={15} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="quick-access-title">{item.label}</div>
                          <div className="quick-access-meta tabular-nums">{item.count}</div>
                        </div>
                      </div>
                      <ArrowUpRight size={14} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
