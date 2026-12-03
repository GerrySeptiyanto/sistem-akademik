import {
  calculateFinalScore,
  convertScoreWithScale,
  getKrsWindowStatus,
  isScheduleConflict,
  sortBySchedule,
} from '../utils/formatters';
import { createInitialMockDatabase } from './mockData';

/**
 * [MOCK ADAPTER SEMENTARA]
 * Meniru logika bisnis & validasi SRS (BR-01 s.d. BR-10, INC-01, INC-02)
 * sambil menunggu dokumentasi endpoint Laravel REST API dari tim backend.
 */
const MOCK_DB_KEY = 'siakad_mock_db_v1';
const MOCK_SESSION_USER_KEY = 'siakad_mock_current_user_id';

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function appError(status, message, fieldErrors = {}) {
  return {
    isAppError: true,
    status,
    message,
    fieldErrors,
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(MOCK_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      let mutated = false;
      if (!Array.isArray(parsed.fakultas) || parsed.fakultas.length === 0) {
        parsed.fakultas = createInitialMockDatabase().fakultas;
        mutated = true;
      }
      if (Array.isArray(parsed.prodi)) {
        const defaultFakultasId = parsed.fakultas[0]?.id ?? 1;
        parsed.prodi = parsed.prodi.map((p) => {
          if (!p.fakultas_id) {
            mutated = true;
            return { ...p, fakultas_id: defaultFakultasId };
          }
          return p;
        });
      }
      if (mutated) saveDb(parsed);
      return parsed;
    }
  } catch {
    // Abaikan error parse storage dan gunakan seed awal
  }
  const initial = createInitialMockDatabase();
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(initial));
  return initial;
}

function saveDb(db) {
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
}

function nextId(list, key) {
  return list.reduce((max, item) => Math.max(max, Number(item[key]) || 0), 0) + 1;
}

function getCurrentUserFromDb(db) {
  const uid = Number(localStorage.getItem(MOCK_SESSION_USER_KEY));
  if (!uid) return null;
  const user = db.users.find((u) => u.id_user === uid);
  if (!user) return null;
  return enrichUser(db, user);
}

function enrichUser(db, user) {
  const safeUser = {
    id_user: user.id_user,
    username: user.username,
    role: user.role,
  };

  if (user.role === 'mahasiswa') {
    const mhs = db.mahasiswa.find((m) => m.id_user === user.id_user);
    const prodi = mhs ? db.prodi.find((p) => p.id_prodi === mhs.id_prodi) : null;
    return {
      ...safeUser,
      nama: mhs?.nama || user.username,
      mahasiswa: mhs ? { ...mhs, prodi } : null,
    };
  }

  if (user.role === 'dosen') {
    const dsn = db.dosen.find((d) => d.id_user === user.id_user);
    return {
      ...safeUser,
      nama: dsn?.nama || user.username,
      dosen: dsn || null,
    };
  }

  return {
    ...safeUser,
    nama: 'Administrator SIAKAD',
  };
}

function enrichKelas(db, k) {
  const mk = db.matakuliah.find((m) => m.id_matakuliah === k.id_matakuliah) || {};
  const prodi = db.prodi.find((p) => p.id_prodi === mk.id_prodi) || {};
  const dosen = db.dosen.find((d) => d.id_dosen === k.id_dosen) || {};
  const periode = db.periode.find((p) => p.id_periode === k.id_periode) || {};
  return {
    ...k,
    kode_matakuliah: mk.kode_matakuliah || '-',
    nama_matakuliah: mk.nama_matakuliah || '-',
    sks: Number(mk.sks || 0),
    semester_standar: mk.semester_standar || '-',
    id_prodi: mk.id_prodi || null,
    nama_prodi: prodi.nama_prodi || '-',
    nama_dosen: dosen.nama || '-',
    nidn: dosen.nidn || '-',
    tahun_ajaran: periode.tahun_ajaran || '-',
    semester: periode.semester || '-',
    periode_aktif: Boolean(periode.status_aktif),
  };
}

function getActivePeriode(db) {
  return db.periode.find((p) => p.status_aktif) || db.periode[db.periode.length - 1] || null;
}

function requireRole(db, allowedRoles) {
  const user = getCurrentUserFromDb(db);
  if (!user) throw appError(401, 'Sesi login tidak valid. Silakan login kembali.');
  if (!allowedRoles.includes(user.role)) {
    throw appError(403, 'Anda tidak memiliki hak akses untuk fitur ini.');
  }
  return user;
}

export const mockAdapter = {
  // ---------------- AUTH (PRA-01) ----------------
  async login({ username, password }) {
    await delay();
    const db = loadDb();
    const found = db.users.find(
      (u) => u.username === String(username).trim() && u.password === password,
    );
    if (!found) {
      throw appError(401, 'Username atau password salah.');
    }
    localStorage.setItem(MOCK_SESSION_USER_KEY, String(found.id_user));
    return {
      token: `mock-sanctum-token-${found.id_user}-${Date.now()}`,
      user: enrichUser(db, found),
    };
  },

  async logout() {
    await delay(100);
    localStorage.removeItem(MOCK_SESSION_USER_KEY);
    return { message: 'Berhasil logout.' };
  },

  async me() {
    await delay(100);
    const db = loadDb();
    const user = getCurrentUserFromDb(db);
    if (!user) throw appError(401, 'Sesi tidak ditemukan.');
    return user;
  },

  // ---------------- ADMIN (UC-A01..UC-A08) ----------------
  async getAdminDashboard() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const activePeriode = getActivePeriode(db);
    const krsStatus = getKrsWindowStatus(activePeriode);

    return {
      stats: {
        totalUsers: db.users.length,
        totalProdi: db.prodi.length,
        totalMahasiswa: db.mahasiswa.length,
        totalDosen: db.dosen.length,
        totalMataKuliah: db.matakuliah.length,
        totalKelasAktif: activePeriode
          ? db.kelas.filter((k) => k.id_periode === activePeriode.id_periode).length
          : 0,
      },
      activePeriode,
      krsStatus,
      recentKelas: db.kelas
        .filter((k) => !activePeriode || k.id_periode === activePeriode.id_periode)
        .slice(0, 5)
        .map((k) => enrichKelas(db, k)),
    };
  },

  // UC-A01: Kelola User
  async getUsers() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.users.map((u) => {
      const mhs = db.mahasiswa.find((m) => m.id_user === u.id_user);
      const dsn = db.dosen.find((d) => d.id_user === u.id_user);
      return {
        id_user: u.id_user,
        username: u.username,
        role: u.role,
        linked_name: mhs?.nama || dsn?.nama || null,
      };
    });
  },

  async createUser(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const username = String(payload.username || '').trim();
    if (!username) throw appError(422, 'Validasi gagal.', { username: 'Username wajib diisi.' });
    if (!payload.password) throw appError(422, 'Validasi gagal.', { password: 'Password wajib diisi.' });
    if (db.users.some((u) => u.username === username)) {
      throw appError(422, 'Username sudah digunakan.', { username: 'Username sudah terdaftar.' });
    }
    const created = {
      id_user: nextId(db.users, 'id_user'),
      username,
      password: payload.password,
      role: payload.role,
    };
    db.users.push(created);
    saveDb(db);
    return { id_user: created.id_user, username: created.username, role: created.role };
  },

  async updateUser(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const idx = db.users.findIndex((u) => u.id_user === Number(id));
    if (idx === -1) throw appError(404, 'User tidak ditemukan.');
    const username = String(payload.username || '').trim();
    if (db.users.some((u) => u.username === username && u.id_user !== Number(id))) {
      throw appError(422, 'Username sudah digunakan.', { username: 'Username sudah terdaftar.' });
    }
    db.users[idx] = {
      ...db.users[idx],
      username,
      role: payload.role || db.users[idx].role,
      password: payload.password ? payload.password : db.users[idx].password,
    };
    saveDb(db);
    return { id_user: db.users[idx].id_user, username: db.users[idx].username, role: db.users[idx].role };
  },

  async deleteUser(id) {
    await delay();
    const db = loadDb();
    const current = requireRole(db, ['admin']);
    const numId = Number(id);
    if (current.id_user === numId) {
      throw appError(409, 'Tidak dapat menghapus akun admin yang sedang login.');
    }
    if (
      db.mahasiswa.some((m) => m.id_user === numId) ||
      db.dosen.some((d) => d.id_user === numId)
    ) {
      throw appError(409, 'Akun user masih terhubung dengan data mahasiswa atau dosen (BR-10).');
    }
    db.users = db.users.filter((u) => u.id_user !== numId);
    saveDb(db);
    return { message: 'User berhasil dihapus.' };
  },

  // Kelola Fakultas
  async getFakultas() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.fakultas.map((f) => ({
      ...f,
      jumlah_prodi: db.prodi.filter((p) => Number(p.fakultas_id) === Number(f.id)).length,
    }));
  },

  async createFakultas(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const kode = String(payload.kode_fakultas || '').trim().toUpperCase();
    const nama = String(payload.nama_fakultas || '').trim();
    if (db.fakultas.some((f) => f.kode_fakultas.toUpperCase() === kode)) {
      throw appError(422, 'Kode fakultas sudah terdaftar.', {
        kode_fakultas: 'Kode fakultas harus unik.',
      });
    }
    const created = { id: nextId(db.fakultas, 'id'), kode_fakultas: kode, nama_fakultas: nama };
    db.fakultas.push(created);
    saveDb(db);
    return created;
  },

  async updateFakultas(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const idx = db.fakultas.findIndex((f) => f.id === Number(id));
    if (idx === -1) throw appError(404, 'Fakultas tidak ditemukan.');
    const kode = String(payload.kode_fakultas || '').trim().toUpperCase();
    if (db.fakultas.some((f) => f.kode_fakultas.toUpperCase() === kode && f.id !== Number(id))) {
      throw appError(422, 'Kode fakultas sudah terdaftar.', {
        kode_fakultas: 'Kode fakultas harus unik.',
      });
    }
    db.fakultas[idx] = {
      ...db.fakultas[idx],
      kode_fakultas: kode,
      nama_fakultas: String(payload.nama_fakultas || '').trim(),
    };
    saveDb(db);
    return db.fakultas[idx];
  },

  async deleteFakultas(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    if (db.prodi.some((p) => Number(p.fakultas_id) === numId)) {
      throw appError(
        409,
        'Fakultas tidak dapat dihapus karena masih memiliki program studi yang terhubung.',
      );
    }
    db.fakultas = db.fakultas.filter((f) => f.id !== numId);
    saveDb(db);
    return { message: 'Data fakultas berhasil dihapus.' };
  },

  // UC-A02: Kelola Prodi
  async getProdi() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.prodi.map((p) => {
      const fak = db.fakultas.find((f) => Number(f.id) === Number(p.fakultas_id));
      return {
        ...p,
        kode_fakultas: fak?.kode_fakultas || '-',
        nama_fakultas: fak?.nama_fakultas || '-',
        jumlah_mahasiswa: db.mahasiswa.filter((m) => m.id_prodi === p.id_prodi).length,
        jumlah_matakuliah: db.matakuliah.filter((mk) => mk.id_prodi === p.id_prodi).length,
      };
    });
  },

  async createProdi(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const fakultasId = Number(payload.fakultas_id);
    if (!db.fakultas.some((f) => Number(f.id) === fakultasId)) {
      throw appError(422, 'Fakultas tidak valid.', { fakultas_id: 'Fakultas wajib dipilih.' });
    }
    const kode = String(payload.kode_prodi || '').trim().toUpperCase();
    const nama = String(payload.nama_prodi || '').trim();
    if (db.prodi.some((p) => p.kode_prodi.toUpperCase() === kode)) {
      throw appError(422, 'Kode prodi sudah terdaftar.', { kode_prodi: 'Kode prodi harus unik.' });
    }
    const created = {
      id_prodi: nextId(db.prodi, 'id_prodi'),
      fakultas_id: fakultasId,
      kode_prodi: kode,
      nama_prodi: nama,
    };
    db.prodi.push(created);
    saveDb(db);
    return created;
  },

  async updateProdi(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const idx = db.prodi.findIndex((p) => p.id_prodi === Number(id));
    if (idx === -1) throw appError(404, 'Program studi tidak ditemukan.');
    const fakultasId = Number(payload.fakultas_id);
    if (!db.fakultas.some((f) => Number(f.id) === fakultasId)) {
      throw appError(422, 'Fakultas tidak valid.', { fakultas_id: 'Fakultas wajib dipilih.' });
    }
    const kode = String(payload.kode_prodi || '').trim().toUpperCase();
    if (db.prodi.some((p) => p.kode_prodi.toUpperCase() === kode && p.id_prodi !== Number(id))) {
      throw appError(422, 'Kode prodi sudah terdaftar.', { kode_prodi: 'Kode prodi harus unik.' });
    }
    db.prodi[idx] = {
      ...db.prodi[idx],
      fakultas_id: fakultasId,
      kode_prodi: kode,
      nama_prodi: String(payload.nama_prodi || '').trim(),
    };
    saveDb(db);
    return db.prodi[idx];
  },

  async deleteProdi(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    if (
      db.mahasiswa.some((m) => m.id_prodi === numId) ||
      db.matakuliah.some((mk) => mk.id_prodi === numId)
    ) {
      throw appError(409, 'Program studi tidak dapat dihapus karena masih memiliki mahasiswa atau mata kuliah (BR-10).');
    }
    db.prodi = db.prodi.filter((p) => p.id_prodi !== numId);
    saveDb(db);
    return { message: 'Program studi berhasil dihapus.' };
  },

  // UC-A03: Kelola Mahasiswa
  async getMahasiswa() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.mahasiswa.map((m) => ({
      ...m,
      nama_prodi: db.prodi.find((p) => p.id_prodi === m.id_prodi)?.nama_prodi || '-',
      username: db.users.find((u) => u.id_user === m.id_user)?.username || '-',
    }));
  },

  async createMahasiswa(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const nim = String(payload.nim || '').trim();
    const idUser = Number(payload.id_user);
    const idProdi = Number(payload.id_prodi);
    if (db.mahasiswa.some((m) => m.nim === nim)) {
      throw appError(422, 'NIM sudah terdaftar.', { nim: 'NIM harus unik.' });
    }
    const userObj = db.users.find((u) => u.id_user === idUser && u.role === 'mahasiswa');
    if (!userObj) {
      throw appError(422, 'Akun user tidak valid.', { id_user: 'Pilih akun user dengan role mahasiswa.' });
    }
    if (db.mahasiswa.some((m) => m.id_user === idUser)) {
      throw appError(422, 'Akun user sudah terhubung ke mahasiswa lain.', { id_user: 'Akun user sudah terpakai.' });
    }
    const created = {
      id_mahasiswa: nextId(db.mahasiswa, 'id_mahasiswa'),
      id_user: idUser,
      id_prodi: idProdi,
      nim,
      nama: String(payload.nama || '').trim(),
    };
    db.mahasiswa.push(created);
    saveDb(db);
    return created;
  },

  async updateMahasiswa(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    const idx = db.mahasiswa.findIndex((m) => m.id_mahasiswa === numId);
    if (idx === -1) throw appError(404, 'Mahasiswa tidak ditemukan.');
    const nim = String(payload.nim || '').trim();
    const idUser = Number(payload.id_user);
    if (db.mahasiswa.some((m) => m.nim === nim && m.id_mahasiswa !== numId)) {
      throw appError(422, 'NIM sudah terdaftar.', { nim: 'NIM harus unik.' });
    }
    if (db.mahasiswa.some((m) => m.id_user === idUser && m.id_mahasiswa !== numId)) {
      throw appError(422, 'Akun user sudah terhubung ke mahasiswa lain.', { id_user: 'Akun user sudah terpakai.' });
    }
    db.mahasiswa[idx] = {
      ...db.mahasiswa[idx],
      id_user: idUser,
      id_prodi: Number(payload.id_prodi),
      nim,
      nama: String(payload.nama || '').trim(),
    };
    saveDb(db);
    return db.mahasiswa[idx];
  },

  async deleteMahasiswa(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    if (db.krs.some((k) => k.id_mahasiswa === numId)) {
      throw appError(409, 'Mahasiswa yang sudah memiliki KRS tidak dapat dihapus (BR-10).');
    }
    db.mahasiswa = db.mahasiswa.filter((m) => m.id_mahasiswa !== numId);
    saveDb(db);
    return { message: 'Data mahasiswa berhasil dihapus.' };
  },

  // UC-A04: Kelola Dosen
  async getDosen() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.dosen.map((d) => ({
      ...d,
      username: db.users.find((u) => u.id_user === d.id_user)?.username || '-',
      jumlah_kelas: db.kelas.filter((k) => k.id_dosen === d.id_dosen).length,
    }));
  },

  async createDosen(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const nidn = String(payload.nidn || '').trim();
    const idUser = Number(payload.id_user);
    if (db.dosen.some((d) => d.nidn === nidn)) {
      throw appError(422, 'NIDN sudah terdaftar.', { nidn: 'NIDN harus unik.' });
    }
    const userObj = db.users.find((u) => u.id_user === idUser && u.role === 'dosen');
    if (!userObj) {
      throw appError(422, 'Akun user tidak valid.', { id_user: 'Pilih akun user dengan role dosen.' });
    }
    if (db.dosen.some((d) => d.id_user === idUser)) {
      throw appError(422, 'Akun user sudah terhubung ke dosen lain.', { id_user: 'Akun user sudah terpakai.' });
    }
    const created = {
      id_dosen: nextId(db.dosen, 'id_dosen'),
      id_user: idUser,
      nidn,
      nama: String(payload.nama || '').trim(),
    };
    db.dosen.push(created);
    saveDb(db);
    return created;
  },

  async updateDosen(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    const idx = db.dosen.findIndex((d) => d.id_dosen === numId);
    if (idx === -1) throw appError(404, 'Dosen tidak ditemukan.');
    const nidn = String(payload.nidn || '').trim();
    const idUser = Number(payload.id_user);
    if (db.dosen.some((d) => d.nidn === nidn && d.id_dosen !== numId)) {
      throw appError(422, 'NIDN sudah terdaftar.', { nidn: 'NIDN harus unik.' });
    }
    if (db.dosen.some((d) => d.id_user === idUser && d.id_dosen !== numId)) {
      throw appError(422, 'Akun user sudah terhubung ke dosen lain.', { id_user: 'Akun user sudah terpakai.' });
    }
    db.dosen[idx] = {
      ...db.dosen[idx],
      id_user: idUser,
      nidn,
      nama: String(payload.nama || '').trim(),
    };
    saveDb(db);
    return db.dosen[idx];
  },

  async deleteDosen(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    if (db.kelas.some((k) => k.id_dosen === numId)) {
      throw appError(409, 'Dosen yang masih mengampu kelas tidak dapat dihapus (BR-10).');
    }
    db.dosen = db.dosen.filter((d) => d.id_dosen !== numId);
    saveDb(db);
    return { message: 'Data dosen berhasil dihapus.' };
  },

  // UC-A05: Kelola Mata Kuliah
  async getMataKuliah() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.matakuliah.map((mk) => ({
      ...mk,
      nama_prodi: db.prodi.find((p) => p.id_prodi === mk.id_prodi)?.nama_prodi || '-',
    }));
  },

  async createMataKuliah(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const kode = String(payload.kode_matakuliah || '').trim().toUpperCase();
    if (db.matakuliah.some((m) => m.kode_matakuliah.toUpperCase() === kode)) {
      throw appError(422, 'Kode mata kuliah sudah terdaftar.', { kode_matakuliah: 'Kode mata kuliah harus unik.' });
    }
    const created = {
      id_matakuliah: nextId(db.matakuliah, 'id_matakuliah'),
      id_prodi: Number(payload.id_prodi),
      kode_matakuliah: kode,
      nama_matakuliah: String(payload.nama_matakuliah || '').trim(),
      sks: Number(payload.sks),
      semester_standar: Number(payload.semester_standar),
    };
    db.matakuliah.push(created);
    saveDb(db);
    return created;
  },

  async updateMataKuliah(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    const idx = db.matakuliah.findIndex((m) => m.id_matakuliah === numId);
    if (idx === -1) throw appError(404, 'Mata kuliah tidak ditemukan.');
    const kode = String(payload.kode_matakuliah || '').trim().toUpperCase();
    if (db.matakuliah.some((m) => m.kode_matakuliah.toUpperCase() === kode && m.id_matakuliah !== numId)) {
      throw appError(422, 'Kode mata kuliah sudah terdaftar.', { kode_matakuliah: 'Kode mata kuliah harus unik.' });
    }
    db.matakuliah[idx] = {
      ...db.matakuliah[idx],
      id_prodi: Number(payload.id_prodi),
      kode_matakuliah: kode,
      nama_matakuliah: String(payload.nama_matakuliah || '').trim(),
      sks: Number(payload.sks),
      semester_standar: Number(payload.semester_standar),
    };
    saveDb(db);
    return db.matakuliah[idx];
  },

  async deleteMataKuliah(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    if (db.kelas.some((k) => k.id_matakuliah === numId)) {
      throw appError(409, 'Mata kuliah yang sudah dibuka menjadi kelas tidak dapat dihapus (BR-10).');
    }
    db.matakuliah = db.matakuliah.filter((m) => m.id_matakuliah !== numId);
    saveDb(db);
    return { message: 'Mata kuliah berhasil dihapus.' };
  },

  // UC-A07: Kelola Periode & Jadwal KRS
  async getPeriode() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.periode.map((p) => ({
      ...p,
      krs_window: getKrsWindowStatus(p),
    }));
  },

  async createPeriode(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    if (new Date(payload.krs_tutup) <= new Date(payload.krs_buka)) {
      throw appError(422, 'Jadwal KRS tidak valid.', {
        krs_tutup: 'Waktu tutup KRS harus setelah waktu buka KRS.',
      });
    }
    const statusAktif = Boolean(payload.status_aktif);
    if (statusAktif) {
      db.periode = db.periode.map((p) => ({ ...p, status_aktif: false }));
    }
    const created = {
      id_periode: nextId(db.periode, 'id_periode'),
      tahun_ajaran: String(payload.tahun_ajaran || '').trim(),
      semester: payload.semester,
      status_aktif: statusAktif,
      max_sks: Number(payload.max_sks),
      krs_buka: payload.krs_buka,
      krs_tutup: payload.krs_tutup,
    };
    db.periode.push(created);
    saveDb(db);
    return created;
  },

  async updatePeriode(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    const idx = db.periode.findIndex((p) => p.id_periode === numId);
    if (idx === -1) throw appError(404, 'Periode tidak ditemukan.');

    const nextBuka = payload.krs_buka ?? db.periode[idx].krs_buka;
    const nextTutup = payload.krs_tutup ?? db.periode[idx].krs_tutup;
    if (nextBuka && nextTutup && new Date(nextTutup) <= new Date(nextBuka)) {
      throw appError(422, 'Jadwal KRS tidak valid.', {
        krs_tutup: 'Waktu tutup KRS harus setelah waktu buka KRS.',
      });
    }

    const statusAktif =
      payload.status_aktif !== undefined ? Boolean(payload.status_aktif) : db.periode[idx].status_aktif;

    if (statusAktif) {
      db.periode = db.periode.map((p) =>
        p.id_periode === numId ? p : { ...p, status_aktif: false },
      );
    }

    db.periode[idx] = {
      ...db.periode[idx],
      ...payload,
      status_aktif: statusAktif,
      max_sks: Number(payload.max_sks ?? db.periode[idx].max_sks),
      krs_buka: nextBuka,
      krs_tutup: nextTutup,
    };
    saveDb(db);
    return db.periode[idx];
  },

  async deletePeriode(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    if (
      db.kelas.some((k) => k.id_periode === numId) ||
      db.krs.some((k) => k.id_periode === numId)
    ) {
      throw appError(409, 'Periode yang masih dipakai kelas atau KRS tidak dapat dihapus (BR-10).');
    }
    db.periode = db.periode.filter((p) => p.id_periode !== numId);
    saveDb(db);
    return { message: 'Periode akademik berhasil dihapus.' };
  },

  // UC-A06: Kelola Kelas
  async getKelas() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    return db.kelas.map((k) => enrichKelas(db, k));
  },

  async createKelas(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    if (payload.jam_selesai <= payload.jam_mulai) {
      throw appError(422, 'Jam kelas tidak valid.', {
        jam_selesai: 'Jam selesai harus setelah jam mulai.',
      });
    }
    const created = {
      id_kelas: nextId(db.kelas, 'id_kelas'),
      id_matakuliah: Number(payload.id_matakuliah),
      id_dosen: Number(payload.id_dosen),
      id_periode: Number(payload.id_periode),
      nama_kelas: String(payload.nama_kelas || '').trim(),
      hari: payload.hari,
      jam_mulai: payload.jam_mulai,
      jam_selesai: payload.jam_selesai,
      ruangan: String(payload.ruangan || '').trim(),
      kuota: Number(payload.kuota),
      jumlah_terisi: 0,
    };
    db.kelas.push(created);
    saveDb(db);
    return enrichKelas(db, created);
  },

  async updateKelas(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    const idx = db.kelas.findIndex((k) => k.id_kelas === numId);
    if (idx === -1) throw appError(404, 'Kelas tidak ditemukan.');
    if (payload.jam_selesai <= payload.jam_mulai) {
      throw appError(422, 'Jam kelas tidak valid.', {
        jam_selesai: 'Jam selesai harus setelah jam mulai.',
      });
    }
    if (Number(payload.kuota) < db.kelas[idx].jumlah_terisi) {
      throw appError(422, 'Kuota tidak valid.', {
        kuota: `Kuota tidak boleh kurang dari jumlah peserta saat ini (${db.kelas[idx].jumlah_terisi}).`,
      });
    }
    db.kelas[idx] = {
      ...db.kelas[idx],
      id_matakuliah: Number(payload.id_matakuliah),
      id_dosen: Number(payload.id_dosen),
      id_periode: Number(payload.id_periode),
      nama_kelas: String(payload.nama_kelas || '').trim(),
      hari: payload.hari,
      jam_mulai: payload.jam_mulai,
      jam_selesai: payload.jam_selesai,
      ruangan: String(payload.ruangan || '').trim(),
      kuota: Number(payload.kuota),
    };
    saveDb(db);
    return enrichKelas(db, db.kelas[idx]);
  },

  async deleteKelas(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    if (db.krsDetail.some((kd) => kd.id_kelas === numId)) {
      throw appError(409, 'Kelas yang sudah memiliki peserta KRS tidak dapat dihapus (BR-10).');
    }
    db.kelas = db.kelas.filter((k) => k.id_kelas !== numId);
    saveDb(db);
    return { message: 'Kelas berhasil dihapus.' };
  },

  // UC-A08: Kelola Skala Nilai
  async getSkalaNilai() {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin', 'dosen']);
    return [...db.skalaNilai].sort((a, b) => Number(b.nilai_min) - Number(a.nilai_min));
  },

  async createSkalaNilai(payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const min = Number(payload.nilai_min);
    const max = Number(payload.nilai_max);
    if (min > max) {
      throw appError(422, 'Rentang nilai tidak valid.', {
        nilai_min: 'Nilai minimum tidak boleh melebihi nilai maksimum.',
      });
    }
    const overlap = db.skalaNilai.some(
      (s) => min <= Number(s.nilai_max) && max >= Number(s.nilai_min),
    );
    if (overlap) {
      throw appError(422, 'Rentang nilai saling tumpang tindih dengan skala nilai yang sudah ada.');
    }
    const created = {
      id_skala: nextId(db.skalaNilai, 'id_skala'),
      nilai_min: min,
      nilai_max: max,
      nilai_huruf: String(payload.nilai_huruf || '').trim().toUpperCase(),
      bobot_mutu: Number(payload.bobot_mutu),
    };
    db.skalaNilai.push(created);
    saveDb(db);
    return created;
  },

  async updateSkalaNilai(id, payload) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    const numId = Number(id);
    const idx = db.skalaNilai.findIndex((s) => s.id_skala === numId);
    if (idx === -1) throw appError(404, 'Skala nilai tidak ditemukan.');
    const min = Number(payload.nilai_min);
    const max = Number(payload.nilai_max);
    if (min > max) {
      throw appError(422, 'Rentang nilai tidak valid.', {
        nilai_min: 'Nilai minimum tidak boleh melebihi nilai maksimum.',
      });
    }
    const overlap = db.skalaNilai.some(
      (s) => s.id_skala !== numId && min <= Number(s.nilai_max) && max >= Number(s.nilai_min),
    );
    if (overlap) {
      throw appError(422, 'Rentang nilai saling tumpang tindih dengan skala nilai lain.');
    }
    db.skalaNilai[idx] = {
      ...db.skalaNilai[idx],
      nilai_min: min,
      nilai_max: max,
      nilai_huruf: String(payload.nilai_huruf || '').trim().toUpperCase(),
      bobot_mutu: Number(payload.bobot_mutu),
    };
    saveDb(db);
    return db.skalaNilai[idx];
  },

  async deleteSkalaNilai(id) {
    await delay();
    const db = loadDb();
    requireRole(db, ['admin']);
    db.skalaNilai = db.skalaNilai.filter((s) => s.id_skala !== Number(id));
    saveDb(db);
    return { message: 'Skala nilai berhasil dihapus.' };
  },

  // ---------------- MAHASISWA (UC-M01..UC-M06) ----------------
  async getMahasiswaProfil() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    if (!user.mahasiswa) throw appError(404, 'Profil mahasiswa tidak ditemukan.');
    return {
      ...user.mahasiswa,
      username: user.username,
      nama_prodi: user.mahasiswa.prodi?.nama_prodi || '-',
      kode_prodi: user.mahasiswa.prodi?.kode_prodi || '-',
    };
  },

  async getMahasiswaDashboard() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    const periode = getActivePeriode(db);
    const krsWindow = getKrsWindowStatus(periode);
    const mhsId = user.mahasiswa?.id_mahasiswa;
    const krs = periode
      ? db.krs.find((k) => k.id_mahasiswa === mhsId && k.id_periode === periode.id_periode)
      : null;

    const activeDetails = krs
      ? db.krsDetail.filter((kd) => kd.id_krs === krs.id_krs && kd.status === 'aktif')
      : [];
    const activeClasses = activeDetails
      .map((kd) => {
        const cls = db.kelas.find((c) => c.id_kelas === kd.id_kelas);
        return cls ? enrichKelas(db, cls) : null;
      })
      .filter(Boolean)
      .sort(sortBySchedule);

    return {
      mahasiswa: await this.getMahasiswaProfil(),
      activePeriode: periode,
      krsWindow,
      totalSks: krs?.total_sks || 0,
      maxSks: periode?.max_sks || 0,
      jumlahKelasAktif: activeClasses.length,
      jadwalTerdekat: activeClasses,
    };
  },

  async getKelasTersedia() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    const periode = getActivePeriode(db);
    const krsWindow = getKrsWindowStatus(periode);
    const mhsId = user.mahasiswa?.id_mahasiswa;
    const krs = periode
      ? db.krs.find((k) => k.id_mahasiswa === mhsId && k.id_periode === periode.id_periode)
      : null;

    const activeDetails = krs
      ? db.krsDetail.filter((kd) => kd.id_krs === krs.id_krs && kd.status === 'aktif')
      : [];
    const activeClasses = activeDetails
      .map((kd) => db.kelas.find((c) => c.id_kelas === kd.id_kelas))
      .filter(Boolean);

    const kelasPeriode = periode
      ? db.kelas.filter((k) => k.id_periode === periode.id_periode)
      : [];

    return {
      activePeriode: periode,
      krsWindow,
      totalSks: krs?.total_sks || 0,
      maxSks: periode?.max_sks || 0,
      items: kelasPeriode.map((k) => {
        const enriched = enrichKelas(db, k);
        const alreadyTakenClass = activeDetails.some((d) => d.id_kelas === k.id_kelas);
        const alreadyTakenMk = activeDetails.some((d) => d.id_matakuliah === k.id_matakuliah);
        const conflictClass = activeClasses.find(
          (ac) => ac.id_kelas !== k.id_kelas && isScheduleConflict(ac, k),
        );
        return {
          ...enriched,
          sudah_diambil: alreadyTakenClass,
          matakuliah_sudah_diambil: alreadyTakenMk,
          bentrok_dengan: conflictClass ? enrichKelas(db, conflictClass).nama_kelas : null,
          penuh: k.jumlah_terisi >= k.kuota,
        };
      }),
    };
  },

  async getKrsMahasiswa() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    const periode = getActivePeriode(db);
    const krsWindow = getKrsWindowStatus(periode);
    const mhsId = user.mahasiswa?.id_mahasiswa;
    const krs = periode
      ? db.krs.find((k) => k.id_mahasiswa === mhsId && k.id_periode === periode.id_periode)
      : null;

    const details = krs ? db.krsDetail.filter((kd) => kd.id_krs === krs.id_krs) : [];
    const items = details.map((kd) => {
      const cls = db.kelas.find((c) => c.id_kelas === kd.id_kelas);
      const enriched = cls ? enrichKelas(db, cls) : {};
      return {
        ...kd,
        ...enriched,
      };
    });

    return {
      activePeriode: periode,
      krsWindow,
      krs: krs || { id_krs: null, id_mahasiswa: mhsId, id_periode: periode?.id_periode, total_sks: 0 },
      items,
    };
  },

  // UC-M01 + INC-01
  async ambilKelas(idKelas) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    const periode = getActivePeriode(db);
    const krsWindow = getKrsWindowStatus(periode);

    if (!krsWindow.open) {
      throw appError(422, krsWindow.reason); // BR-01
    }

    const kelas = db.kelas.find((k) => k.id_kelas === Number(idKelas));
    if (!kelas || kelas.id_periode !== periode.id_periode) {
      throw appError(404, 'Kelas tidak ditemukan pada periode aktif.');
    }

    if (kelas.jumlah_terisi >= kelas.kuota) {
      throw appError(422, 'Kuota kelas sudah penuh (BR-02).');
    }

    const mk = db.matakuliah.find((m) => m.id_matakuliah === kelas.id_matakuliah);
    const mhsId = user.mahasiswa?.id_mahasiswa;

    let krs = db.krs.find((k) => k.id_mahasiswa === mhsId && k.id_periode === periode.id_periode);
    if (!krs) {
      krs = {
        id_krs: nextId(db.krs, 'id_krs'),
        id_mahasiswa: mhsId,
        id_periode: periode.id_periode,
        total_sks: 0,
      };
      db.krs.push(krs);
    }

    const existingSameMk = db.krsDetail.find(
      (kd) => kd.id_krs === krs.id_krs && kd.id_matakuliah === kelas.id_matakuliah,
    );
    if (existingSameMk && existingSameMk.status === 'aktif') {
      throw appError(422, 'Mata kuliah ini sudah Anda ambil pada KRS periode ini (BR-05).');
    }

    const activeDetails = db.krsDetail.filter(
      (kd) => kd.id_krs === krs.id_krs && kd.status === 'aktif',
    );

    if (krs.total_sks + Number(mk.sks) > periode.max_sks) {
      throw appError(
        422,
        `Total SKS akan melebihi batas maksimal ${periode.max_sks} SKS (BR-03).`,
      );
    }

    for (const detail of activeDetails) {
      const takenClass = db.kelas.find((c) => c.id_kelas === detail.id_kelas);
      if (takenClass && isScheduleConflict(takenClass, kelas)) {
        const takenEnriched = enrichKelas(db, takenClass);
        throw appError(
          422,
          `Jadwal bentrok dengan kelas ${takenEnriched.nama_kelas} (${takenEnriched.hari} ${takenEnriched.jam_mulai}-${takenEnriched.jam_selesai}) (BR-04).`,
        );
      }
    }

    if (existingSameMk && existingSameMk.status === 'batal') {
      // Re-aktivasi baris jika mata kuliah yang sama sebelumnya di-drop (menjaga UK id_krs + id_matakuliah)
      existingSameMk.id_kelas = kelas.id_kelas;
      existingSameMk.status = 'aktif';
      existingSameMk.tanggal_ambil = new Date().toISOString();
      existingSameMk.tanggal_batal = null;
    } else {
      db.krsDetail.push({
        id_krs_detail: nextId(db.krsDetail, 'id_krs_detail'),
        id_krs: krs.id_krs,
        id_kelas: kelas.id_kelas,
        id_matakuliah: kelas.id_matakuliah,
        tanggal_ambil: new Date().toISOString(),
        status: 'aktif',
        tanggal_batal: null,
      });
    }

    kelas.jumlah_terisi += 1;
    krs.total_sks += Number(mk.sks);
    saveDb(db);
    return { message: `Berhasil mengambil kelas ${kelas.nama_kelas}.` };
  },

  // UC-M02 + BR-06
  async batalkanKelas(idKrsDetail) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    const periode = getActivePeriode(db);
    const krsWindow = getKrsWindowStatus(periode);

    if (!krsWindow.open) {
      throw appError(422, krsWindow.reason); // BR-01
    }

    const detail = db.krsDetail.find((kd) => kd.id_krs_detail === Number(idKrsDetail));
    if (!detail) throw appError(404, 'Data KRS kelas tidak ditemukan.');

    const krs = db.krs.find((k) => k.id_krs === detail.id_krs);
    if (!krs || krs.id_mahasiswa !== user.mahasiswa?.id_mahasiswa) {
      throw appError(403, 'Anda tidak berhak membatalkan kelas milik mahasiswa lain (BR-07).');
    }
    if (detail.status === 'batal') {
      throw appError(422, 'Kelas ini sudah berstatus batal.');
    }

    const kelas = db.kelas.find((k) => k.id_kelas === detail.id_kelas);
    const mk = db.matakuliah.find((m) => m.id_matakuliah === detail.id_matakuliah);

    detail.status = 'batal';
    detail.tanggal_batal = new Date().toISOString();
    if (kelas && kelas.jumlah_terisi > 0) kelas.jumlah_terisi -= 1;
    if (krs && mk) krs.total_sks = Math.max(0, krs.total_sks - Number(mk.sks));

    saveDb(db);
    return { message: `Kelas ${kelas?.nama_kelas || ''} berhasil dibatalkan.` };
  },

  // UC-M04
  async getJadwalMahasiswa() {
    await delay();
    const krsData = await this.getKrsMahasiswa();
    return {
      activePeriode: krsData.activePeriode,
      items: krsData.items.filter((item) => item.status === 'aktif').sort(sortBySchedule),
    };
  },

  // UC-M05
  async getNilaiMahasiswa() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    const mhsId = user.mahasiswa?.id_mahasiswa;
    const krsList = db.krs.filter((k) => k.id_mahasiswa === mhsId);
    const krsIds = krsList.map((k) => k.id_krs);

    const activeDetails = db.krsDetail.filter(
      (kd) => krsIds.includes(kd.id_krs) && kd.status === 'aktif',
    );

    const items = activeDetails.map((kd) => {
      const cls = db.kelas.find((c) => c.id_kelas === kd.id_kelas);
      const enriched = cls ? enrichKelas(db, cls) : {};
      const nilai = db.nilai.find((n) => n.id_krs_detail === kd.id_krs_detail) || null;
      return {
        id_krs_detail: kd.id_krs_detail,
        ...enriched,
        nilai_tugas: nilai?.nilai_tugas ?? null,
        nilai_uts: nilai?.nilai_uts ?? null,
        nilai_uas: nilai?.nilai_uas ?? null,
        nilai_akhir: nilai?.nilai_akhir ?? null,
        nilai_huruf: nilai?.nilai_huruf ?? null,
        bobot_mutu: nilai?.bobot_mutu ?? null,
        tersedia: Boolean(nilai),
      };
    });

    const graded = items.filter((i) => i.tersedia);
    const totalSksGraded = graded.reduce((sum, i) => sum + Number(i.sks || 0), 0);
    const totalBobot = graded.reduce(
      (sum, i) => sum + Number(i.sks || 0) * Number(i.bobot_mutu || 0),
      0,
    );
    const ipk = totalSksGraded > 0 ? Number((totalBobot / totalSksGraded).toFixed(2)) : 0;

    return { items, ipk, totalSksDinilai: totalSksGraded };
  },

  // UC-M06
  async getAbsensiMahasiswa() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['mahasiswa']);
    const mhsId = user.mahasiswa?.id_mahasiswa;
    const krsIds = db.krs.filter((k) => k.id_mahasiswa === mhsId).map((k) => k.id_krs);
    const activeDetails = db.krsDetail.filter(
      (kd) => krsIds.includes(kd.id_krs) && kd.status === 'aktif',
    );

    return activeDetails.map((kd) => {
      const cls = db.kelas.find((c) => c.id_kelas === kd.id_kelas);
      const enriched = cls ? enrichKelas(db, cls) : {};
      const meetings = db.pertemuan
        .filter((p) => p.id_kelas === kd.id_kelas)
        .sort((a, b) => a.pertemuan_ke - b.pertemuan_ke);

      const records = meetings.map((m) => {
        const abs = db.absensi.find(
          (a) => a.id_krs_detail === kd.id_krs_detail && a.id_pertemuan === m.id_pertemuan,
        );
        return {
          id_pertemuan: m.id_pertemuan,
          pertemuan_ke: m.pertemuan_ke,
          tanggal: m.tanggal,
          status: abs?.status || 'belum_dicatat',
        };
      });

      const counts = {
        hadir: records.filter((r) => r.status === 'hadir').length,
        izin: records.filter((r) => r.status === 'izin').length,
        sakit: records.filter((r) => r.status === 'sakit').length,
        alfa: records.filter((r) => r.status === 'alfa').length,
      };
      const totalRecorded = counts.hadir + counts.izin + counts.sakit + counts.alfa;
      const persentaseHadir =
        totalRecorded > 0 ? Math.round((counts.hadir / totalRecorded) * 100) : 0;

      return {
        id_krs_detail: kd.id_krs_detail,
        ...enriched,
        total_pertemuan: meetings.length,
        ...counts,
        persentase_hadir: persentaseHadir,
        rincian: records,
      };
    });
  },

  // ---------------- DOSEN (UC-D01..UC-D05) ----------------
  async getDosenDashboard() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const dosenId = user.dosen?.id_dosen;
    const periode = getActivePeriode(db);
    const myClasses = db.kelas.filter(
      (k) => k.id_dosen === dosenId && (!periode || k.id_periode === periode.id_periode),
    );
    const totalMahasiswa = myClasses.reduce((sum, k) => sum + Number(k.jumlah_terisi || 0), 0);
    const totalPertemuan = db.pertemuan.filter((p) =>
      myClasses.some((c) => c.id_kelas === p.id_kelas),
    ).length;

    return {
      dosen: user.dosen,
      activePeriode: periode,
      stats: {
        totalKelasDiampu: myClasses.length,
        totalMahasiswa,
        totalPertemuan,
      },
      kelas: myClasses.map((k) => enrichKelas(db, k)).sort(sortBySchedule),
    };
  },

  async getDosenKelas() {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const dosenId = user.dosen?.id_dosen;
    return db.kelas
      .filter((k) => k.id_dosen === dosenId)
      .map((k) => enrichKelas(db, k))
      .sort(sortBySchedule);
  },

  async getPesertaKelasDosen(idKelas) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const kelas = db.kelas.find((k) => k.id_kelas === Number(idKelas));
    if (!kelas) throw appError(404, 'Kelas tidak ditemukan.');
    if (kelas.id_dosen !== user.dosen?.id_dosen) {
      throw appError(403, 'Anda tidak mengampu kelas ini (BR-07).');
    }

    const activeDetails = db.krsDetail.filter(
      (kd) => kd.id_kelas === kelas.id_kelas && kd.status === 'aktif', // BR-08
    );

    const peserta = activeDetails.map((kd) => {
      const krs = db.krs.find((k) => k.id_krs === kd.id_krs);
      const mhs = db.mahasiswa.find((m) => m.id_mahasiswa === krs?.id_mahasiswa);
      const prodi = db.prodi.find((p) => p.id_prodi === mhs?.id_prodi);
      return {
        id_krs_detail: kd.id_krs_detail,
        id_mahasiswa: mhs?.id_mahasiswa,
        nim: mhs?.nim || '-',
        nama: mhs?.nama || '-',
        nama_prodi: prodi?.nama_prodi || '-',
        tanggal_ambil: kd.tanggal_ambil,
      };
    });

    return {
      kelas: enrichKelas(db, kelas),
      peserta,
    };
  },

  async getPertemuanDosen(idKelas) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const kelas = db.kelas.find((k) => k.id_kelas === Number(idKelas));
    if (!kelas) throw appError(404, 'Kelas tidak ditemukan.');
    if (kelas.id_dosen !== user.dosen?.id_dosen) {
      throw appError(403, 'Anda tidak mengampu kelas ini (BR-07).');
    }

    return db.pertemuan
      .filter((p) => p.id_kelas === kelas.id_kelas)
      .sort((a, b) => a.pertemuan_ke - b.pertemuan_ke)
      .map((p) => ({
        ...p,
        jumlah_tercatat: db.absensi.filter((a) => a.id_pertemuan === p.id_pertemuan).length,
      }));
  },

  async createPertemuanDosen(idKelas, payload) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const kelas = db.kelas.find((k) => k.id_kelas === Number(idKelas));
    if (!kelas) throw appError(404, 'Kelas tidak ditemukan.');
    if (kelas.id_dosen !== user.dosen?.id_dosen) {
      throw appError(403, 'Anda tidak mengampu kelas ini (BR-07).');
    }

    const pertemuanKe = Number(payload.pertemuan_ke);
    if (
      db.pertemuan.some((p) => p.id_kelas === kelas.id_kelas && p.pertemuan_ke === pertemuanKe)
    ) {
      throw appError(422, 'Nomor pertemuan sudah dipakai pada kelas ini.', {
        pertemuan_ke: `Pertemuan ke-${pertemuanKe} sudah ada.`,
      });
    }

    const created = {
      id_pertemuan: nextId(db.pertemuan, 'id_pertemuan'),
      id_kelas: kelas.id_kelas,
      pertemuan_ke: pertemuanKe,
      tanggal: payload.tanggal,
    };
    db.pertemuan.push(created);
    saveDb(db);
    return created;
  },

  async deletePertemuanDosen(idKelas, idPertemuan) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const kelas = db.kelas.find((k) => k.id_kelas === Number(idKelas));
    if (!kelas || kelas.id_dosen !== user.dosen?.id_dosen) {
      throw appError(403, 'Akses ditolak.');
    }
    const numPertemuan = Number(idPertemuan);
    db.absensi = db.absensi.filter((a) => a.id_pertemuan !== numPertemuan);
    db.pertemuan = db.pertemuan.filter((p) => p.id_pertemuan !== numPertemuan);
    saveDb(db);
    return { message: 'Pertemuan berhasil dihapus.' };
  },

  async getAbsensiPertemuan(idKelas, idPertemuan) {
    await delay();
    const db = loadDb();
    const { peserta } = await this.getPesertaKelasDosen(idKelas);
    const numPertemuan = Number(idPertemuan);
    const pertemuan = db.pertemuan.find(
      (p) => p.id_pertemuan === numPertemuan && p.id_kelas === Number(idKelas),
    );
    if (!pertemuan) throw appError(404, 'Pertemuan tidak ditemukan.');

    return {
      pertemuan,
      items: peserta.map((p) => {
        const rec = db.absensi.find(
          (a) => a.id_krs_detail === p.id_krs_detail && a.id_pertemuan === numPertemuan,
        );
        return {
          ...p,
          status: rec?.status || '',
        };
      }),
    };
  },

  async saveAbsensiPertemuan(idKelas, idPertemuan, records) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const kelas = db.kelas.find((k) => k.id_kelas === Number(idKelas));
    if (!kelas || kelas.id_dosen !== user.dosen?.id_dosen) {
      throw appError(403, 'Anda tidak berhak mengisi absensi kelas ini (BR-07).');
    }

    const numPertemuan = Number(idPertemuan);
    if (!Array.isArray(records) || records.length === 0) {
      throw appError(422, 'Daftar kehadiran peserta tidak boleh kosong.');
    }

    const missing = records.some((r) => !r.status);
    if (missing) {
      throw appError(422, 'Setiap peserta terdaftar wajib memiliki status kehadiran.');
    }

    records.forEach((rec) => {
      const krsDetail = db.krsDetail.find((kd) => kd.id_krs_detail === Number(rec.id_krs_detail));
      if (!krsDetail || krsDetail.status !== 'aktif') {
        throw appError(422, 'Absensi hanya dapat diisi untuk peserta aktif (BR-08).');
      }

      const existingIdx = db.absensi.findIndex(
        (a) => a.id_krs_detail === krsDetail.id_krs_detail && a.id_pertemuan === numPertemuan,
      );
      if (existingIdx !== -1) {
        db.absensi[existingIdx].status = rec.status;
      } else {
        db.absensi.push({
          id_absensi: nextId(db.absensi, 'id_absensi'),
          id_krs_detail: krsDetail.id_krs_detail,
          id_pertemuan: numPertemuan,
          status: rec.status,
        });
      }
    });

    saveDb(db);
    return { message: 'Data absensi pertemuan berhasil disimpan.' };
  },

  async getNilaiKelasDosen(idKelas) {
    await delay();
    const db = loadDb();
    const { kelas, peserta } = await this.getPesertaKelasDosen(idKelas);
    return {
      kelas,
      skalaNilai: [...db.skalaNilai].sort((a, b) => Number(b.nilai_min) - Number(a.nilai_min)),
      items: peserta.map((p) => {
        const nilai = db.nilai.find((n) => n.id_krs_detail === p.id_krs_detail);
        return {
          ...p,
          nilai_tugas: nilai?.nilai_tugas ?? '',
          nilai_uts: nilai?.nilai_uts ?? '',
          nilai_uas: nilai?.nilai_uas ?? '',
          nilai_akhir: nilai?.nilai_akhir ?? null,
          nilai_huruf: nilai?.nilai_huruf ?? null,
          bobot_mutu: nilai?.bobot_mutu ?? null,
        };
      }),
    };
  },

  // UC-D05 + INC-02
  async saveNilaiKelasDosen(idKelas, entries) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, ['dosen']);
    const kelas = db.kelas.find((k) => k.id_kelas === Number(idKelas));
    if (!kelas || kelas.id_dosen !== user.dosen?.id_dosen) {
      throw appError(403, 'Anda tidak berhak menginput nilai kelas ini (BR-07).');
    }

    entries.forEach((entry) => {
      const krsDetail = db.krsDetail.find((kd) => kd.id_krs_detail === Number(entry.id_krs_detail));
      if (!krsDetail || krsDetail.status !== 'aktif') {
        throw appError(422, 'Nilai hanya dapat diinput untuk mahasiswa aktif (BR-08).');
      }

      const t = Number(entry.nilai_tugas);
      const ut = Number(entry.nilai_uts);
      const ua = Number(entry.nilai_uas);
      if ([t, ut, ua].some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
        throw appError(422, `Nilai untuk ${entry.nama || 'mahasiswa'} harus di antara 0 - 100.`);
      }

      const nilaiAkhir = calculateFinalScore(t, ut, ua);
      const converted = convertScoreWithScale(nilaiAkhir, db.skalaNilai);

      const existingIdx = db.nilai.findIndex((n) => n.id_krs_detail === krsDetail.id_krs_detail);
      const row = {
        id_nilai: existingIdx !== -1 ? db.nilai[existingIdx].id_nilai : nextId(db.nilai, 'id_nilai'),
        id_krs_detail: krsDetail.id_krs_detail,
        nilai_tugas: t,
        nilai_uts: ut,
        nilai_uas: ua,
        nilai_akhir: nilaiAkhir,
        nilai_huruf: converted.nilai_huruf,
        bobot_mutu: converted.bobot_mutu,
      };

      if (existingIdx !== -1) {
        db.nilai[existingIdx] = row;
      } else {
        db.nilai.push(row);
      }
    });

    saveDb(db);
    return { message: 'Nilai mahasiswa berhasil disimpan dan dikonversi.' };
  },
};
