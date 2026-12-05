# Dokumentasi RESTful API SIAKAD (Laravel + Sanctum + PostgreSQL)

Dokumentasi ini menjadi acuan kontrak API resmi antara tim **Backend (Laravel)**, **Frontend (React)**, dan pengujian **Bruno**.

---

## 1. Menjalankan Backend Lokal

### Prasyarat
- **PHP `>= 8.4.1`** (misalnya `C:\wamp64\bin\php\php8.4.15\php.exe` pada WAMP Windows) dengan ekstensi `pdo_pgsql` dan `pgsql` aktif.
- **Composer**
- **PostgreSQL** (`127.0.0.1:5432`)

### Langkah Instalasi & Menjalankan Server
1. Masuk ke folder `backend/`:
   ```bash
   cd backend
   composer install
   ```
2. Salin `.env.example` menjadi `.env` (jangan pernah commit `.env` ke Git), lalu generate app key:
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
3. Konfigurasikan koneksi PostgreSQL di `backend/.env` sesuai kredensial lokal masing-masing:
   ```env
   DB_CONNECTION=pgsql
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_DATABASE=siakad
   DB_USERNAME=postgres
   DB_PASSWORD=<password_lokal_anda>
   ```
4. Jalankan migrasi dan seeder:
   ```bash
   php artisan migrate:fresh --seed
   ```
5. Jalankan server backend:
   ```bash
   php artisan serve
   ```
   Base URL API: `http://127.0.0.1:8000/api`
6. Jalankan pengujian otomatis PHPUnit:
   ```bash
   php artisan test
   ```

### Akun Bawaan Seeder (Development)
| Role | Username | Password |
|---|---|---|
| `admin` | `admin` | `Admin123!` |
| `dosen` | `dosen1` | `Dosen123!` |
| `dosen` | `dosen2` | `Dosen123!` |
| `mahasiswa` | `672024045` | `Mahasiswa123!` |
| `mahasiswa` | `672024037` | `Mahasiswa123!` |
| `mahasiswa` | `672024054` | `Mahasiswa123!` |

---

## 2. Konvensi Request, Autentikasi, & Respons JSON

- **Header Wajib**:
  - `Accept: application/json`
  - `Content-Type: application/json` (untuk `POST`/`PUT`)
  - `Authorization: Bearer <token>` (untuk seluruh endpoint selain `POST /api/login`)
- **Format Respons Sukses**:
  - Data tunggal / koleksi: `{ "data": ... }` (ditambah `"message": "..."` pada proses simpan/ubah)
  - Aksi hapus / pembatalan: `{ "message": "..." }`
- **Format Respons Error**:
  - `401 Unauthorized`: `{ "message": "Sesi login tidak valid. Silakan login kembali." }`
  - `403 Forbidden`: `{ "message": "Anda tidak memiliki hak akses untuk fitur ini." }`
  - `404 Not Found`: `{ "message": "Data atau endpoint yang diminta tidak ditemukan." }`
  - `409 Conflict` (`BR-10`): `{ "message": "... tidak dapat dihapus karena masih digunakan ..." }`
  - `422 Unprocessable Entity`: `{ "message": "...", "errors": { "field": ["pesan"] } }`

---

## 3. Daftar Endpoint API

### A. Autentikasi (`PRA-01`)

| Method | Endpoint | Role | Keterangan |
|---|---|---|---|
| `POST` | `/api/login` | Publik | Verifikasi `username` & `password`, mengembalikan Sanctum token + profil user. |
| `POST` | `/api/logout` | Semua (`auth:sanctum`) | Mencabut token Sanctum aktif. |
| `GET` | `/api/me` | Semua (`auth:sanctum`) | Mengambil profil akun yang sedang login. |

**Body `POST /api/login`:**
```json
{
  "username": "672024045",
  "password": "Mahasiswa123!"
}
```

**Respons `200 OK`:**
```json
{
  "message": "Login berhasil.",
  "data": {
    "token": "1|plainTextSanctumToken...",
    "user": {
      "id_user": 4,
      "username": "672024045",
      "role": "mahasiswa",
      "nama": "Gerry Septiyanto",
      "mahasiswa": {
        "id_mahasiswa": 1,
        "id_user": 4,
        "id_prodi": 1,
        "nim": "672024045",
        "nama": "Gerry Septiyanto",
        "prodi": {
          "id_prodi": 1,
          "fakultas_id": 1,
          "kode_prodi": "TI",
          "nama_prodi": "Teknik Informatika"
        }
      }
    }
  }
}
```

---

### B. Portal Admin (`auth:sanctum`, `role:admin`)

| Method | Endpoint | Use Case | Parameter / Body |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | — | Statistik master data, periode aktif, `krsStatus`, `recentKelas`. |
| `GET` | `/api/admin/users` | `UC-A01` | Query: `search`, `role` |
| `POST` | `/api/admin/users` | `UC-A01` | `username`, `password`, `role` (`admin\|dosen\|mahasiswa`) |
| `GET` | `/api/admin/users/{user}` | `UC-A01` | Path: `id_user` |
| `PUT` | `/api/admin/users/{user}` | `UC-A01` | `username`, `role`, `password` (opsional) |
| `DELETE` | `/api/admin/users/{user}` | `UC-A01` | Tolak `409` jika akun sendiri atau terhubung `mahasiswa`/`dosen` (`BR-10`). |
| `GET` | `/api/admin/fakultas` | — | Query: `search` |
| `POST` | `/api/admin/fakultas` | — | `kode_fakultas`, `nama_fakultas` |
| `GET` | `/api/admin/fakultas/{fakultas}` | — | Path: `id` |
| `PUT` | `/api/admin/fakultas/{fakultas}` | — | `kode_fakultas`, `nama_fakultas` |
| `DELETE` | `/api/admin/fakultas/{fakultas}` | — | Tolak `409` jika masih memiliki `prodi` (`BR-10`). |
| `GET` | `/api/admin/prodi` | `UC-A02` | Query: `search`, `fakultas_id` |
| `POST` | `/api/admin/prodi` | `UC-A02` | `fakultas_id`, `kode_prodi`, `nama_prodi` |
| `GET` | `/api/admin/prodi/{prodi}` | `UC-A02` | Path: `id_prodi` |
| `PUT` | `/api/admin/prodi/{prodi}` | `UC-A02` | `fakultas_id`, `kode_prodi`, `nama_prodi` |
| `DELETE` | `/api/admin/prodi/{prodi}` | `UC-A02` | Tolak `409` jika dipakai `mahasiswa`/`matakuliah` (`BR-10`). |
| `GET` | `/api/admin/mahasiswa` | `UC-A03` | Query: `search`, `id_prodi` |
| `POST` | `/api/admin/mahasiswa` | `UC-A03` | `id_user` (role `mahasiswa`), `id_prodi`, `nim`, `nama` |
| `GET` | `/api/admin/mahasiswa/{mahasiswa}` | `UC-A03` | Path: `id_mahasiswa` |
| `PUT` | `/api/admin/mahasiswa/{mahasiswa}` | `UC-A03` | `id_user`, `id_prodi`, `nim`, `nama` |
| `DELETE` | `/api/admin/mahasiswa/{mahasiswa}` | `UC-A03` | Tolak `409` jika sudah memiliki `krs` (`BR-10`). |
| `GET` | `/api/admin/dosen` | `UC-A04` | Query: `search` |
| `POST` | `/api/admin/dosen` | `UC-A04` | `id_user` (role `dosen`), `nidn`, `nama` |
| `GET` | `/api/admin/dosen/{dosen}` | `UC-A04` | Path: `id_dosen` |
| `PUT` | `/api/admin/dosen/{dosen}` | `UC-A04` | `id_user`, `nidn`, `nama` |
| `DELETE` | `/api/admin/dosen/{dosen}` | `UC-A04` | Tolak `409` jika masih mengampu `kelas` (`BR-10`). |
| `GET` | `/api/admin/mata-kuliah` | `UC-A05` | Query: `search`, `id_prodi` |
| `POST` | `/api/admin/mata-kuliah` | `UC-A05` | `id_prodi`, `kode_matakuliah`, `nama_matakuliah`, `sks`, `semester_standar` |
| `GET` | `/api/admin/mata-kuliah/{matakuliah}` | `UC-A05` | Path: `id_matakuliah` |
| `PUT` | `/api/admin/mata-kuliah/{matakuliah}` | `UC-A05` | Sama seperti `POST` |
| `DELETE` | `/api/admin/mata-kuliah/{matakuliah}` | `UC-A05` | Tolak `409` jika sudah dibuka menjadi `kelas` (`BR-10`). |
| `GET` | `/api/admin/periode` | `UC-A07` | Daftar periode + `krs_window` |
| `POST` | `/api/admin/periode` | `UC-A07` | `tahun_ajaran`, `semester`, `status_aktif`, `max_sks`, `krs_buka`, `krs_tutup` |
| `GET` | `/api/admin/periode/{periode}` | `UC-A07` | Path: `id_periode` |
| `PUT` | `/api/admin/periode/{periode}` | `UC-A07` | Sama seperti `POST` |
| `PUT` | `/api/admin/jadwal-krs/{periode}` | `UC-A07` | `krs_buka`, `krs_tutup`, `max_sks` (opsional), `status_aktif` (opsional) |
| `DELETE` | `/api/admin/periode/{periode}` | `UC-A07` | Tolak `409` jika dipakai `kelas` atau `krs` (`BR-10`). |
| `GET` | `/api/admin/kelas` | `UC-A06` | Query: `search`, `id_periode`, `id_matakuliah`, `id_dosen` |
| `POST` | `/api/admin/kelas` | `UC-A06` | `id_matakuliah`, `id_dosen`, `id_periode`, `nama_kelas`, `hari`, `jam_mulai`, `jam_selesai`, `ruangan`, `kuota` |
| `GET` | `/api/admin/kelas/{kelas}` | `UC-A06` | Path: `id_kelas` |
| `PUT` | `/api/admin/kelas/{kelas}` | `UC-A06` | Sama seperti `POST` (`kuota >= jumlah_terisi`) |
| `DELETE` | `/api/admin/kelas/{kelas}` | `UC-A06` | Tolak `409` jika memiliki `krs_detail` atau `pertemuan` (`BR-10`). |
| `GET` | `/api/admin/skala-nilai` | `UC-A08` | Diurutkan `nilai_min` tertinggi. |
| `POST` | `/api/admin/skala-nilai` | `UC-A08` | `nilai_min`, `nilai_max`, `nilai_huruf`, `bobot_mutu` (validasi anti-overlap). |
| `GET` | `/api/admin/skala-nilai/{skalaNilai}` | `UC-A08` | Path: `id_skala` |
| `PUT` | `/api/admin/skala-nilai/{skalaNilai}` | `UC-A08` | Sama seperti `POST` |
| `DELETE` | `/api/admin/skala-nilai/{skalaNilai}` | `UC-A08` | Hapus skala nilai |

---

### C. Portal Mahasiswa (`auth:sanctum`, `role:mahasiswa`)

| Method | Endpoint | Use Case | Keterangan |
|---|---|---|---|
| `GET` | `/api/mahasiswa/dashboard` | — | Profil, periode aktif, `krsWindow`, `totalSks`, `maxSks`, `jadwalTerdekat`. |
| `GET` | `/api/mahasiswa/profil` | — | Data mahasiswa + prodi + username. |
| `GET` | `/api/mahasiswa/kelas-tersedia` | `UC-M01` | Query opsional `search`, `id_prodi`; menampilkan flag `sudah_diambil`, `matakuliah_sudah_diambil`, `bentrok_dengan`, `penuh`. |
| `GET` | `/api/mahasiswa/krs` | `UC-M03` | Query opsional `id_periode`; daftar item KRS (`aktif` & `batal`) + `total_sks`. |
| `POST` | `/api/mahasiswa/krs/ambil` | `UC-M01`, `INC-01` | Body: `{ "id_kelas": 1 }`. Validasi `BR-01`..`BR-06` dalam `DB::transaction` + row locking. |
| `POST` | `/api/mahasiswa/krs/{idKrsDetail}/batal` | `UC-M02`, `BR-06` | Drop kelas (`status='batal'`, isi `tanggal_batal`, kurangi `jumlah_terisi` & `total_sks`). |
| `GET` | `/api/mahasiswa/jadwal` | `UC-M04` | Jadwal kelas `aktif` periode berjalan, terurut `hari` & `jam_mulai`. |
| `GET` | `/api/mahasiswa/nilai` | `UC-M05` | Nilai tugas, UTS, UAS, akhir, huruf, bobot mutu, serta `ipk` & `totalSksDinilai`. |
| `GET` | `/api/mahasiswa/absensi` | `UC-M06` | Rekap kehadiran (`hadir`, `izin`, `sakit`, `alpha`, `persentase_hadir`, `rincian`). |

---

### D. Portal Dosen (`auth:sanctum`, `role:dosen`)

| Method | Endpoint | Use Case | Keterangan |
|---|---|---|---|
| `GET` | `/api/dosen/dashboard` | — | Ringkasan kelas diampu, total mahasiswa, total pertemuan. |
| `GET` | `/api/dosen/kelas` | `UC-D01` | Daftar kelas yang diampu dosen login (query opsional `id_periode`). |
| `GET` | `/api/dosen/kelas/{kelas}/peserta` | `UC-D02` | Daftar peserta aktif (`status='aktif'`) pada kelas (`BR-07`, `BR-08`). |
| `GET` | `/api/dosen/kelas/{kelas}/pertemuan` | `UC-D03` | Daftar pertemuan kelas + `jumlah_tercatat`. |
| `POST` | `/api/dosen/kelas/{kelas}/pertemuan` | `UC-D03` | Body: `{ "pertemuan_ke": 2, "tanggal": "2026-12-10" }`. |
| `DELETE` | `/api/dosen/kelas/{kelas}/pertemuan/{pertemuan}` | — | Tolak `409` jika pertemuan sudah memiliki catatan absensi. |
| `GET` | `/api/dosen/kelas/{kelas}/pertemuan/{pertemuan}/absensi` | `UC-D04` | Lembar absensi seluruh peserta aktif pada pertemuan. |
| `POST` | `/api/dosen/kelas/{kelas}/pertemuan/{pertemuan}/absensi` | `UC-D04` | Body: `{ "absensi": [{ "id_krs_detail": 1, "status": "hadir" }] }`. Status valid: `hadir\|izin\|sakit\|alpha`. |
| `GET` | `/api/dosen/kelas/{kelas}/nilai` | `UC-D05` | Daftar peserta aktif beserta nilai & daftar `skalaNilai`. |
| `POST` | `/api/dosen/kelas/{kelas}/nilai` | `UC-D05`, `INC-02` | Body: `{ "nilai": [{ "id_krs_detail": 1, "nilai_tugas": 90, "nilai_uts": 86, "nilai_uas": 88 }] }`. Nilai akhir `30% Tugas + 30% UTS + 40% UAS` otomatis dikonversi ke `nilai_huruf` & `bobot_mutu` (`BR-09`). |

---

## 4. Pengujian dengan Bruno

Koleksi Bruno siap pakai tersedia di folder `documentation/bruno/`:
1. Buka aplikasi **Bruno** -> **Open Collection** -> pilih folder `documentation/bruno`.
2. Pilih environment **`local`** (`baseUrl = http://127.0.0.1:8000/api`).
3. Jalankan request **`Auth / Login`** sesuai role (`admin`, `dosen1`, atau `672024045`). Script post-response akan menyimpan `token` secara otomatis ke environment variable `token`.
4. Uji endpoint Admin, Mahasiswa, dan Dosen.
