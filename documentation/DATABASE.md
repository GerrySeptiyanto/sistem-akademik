# Dokumentasi Database SIAKAD (PostgreSQL + Laravel Eloquent)

Dokumen ini menjelaskan rancangan skema database, relasi Eloquent, aturan integritas PostgreSQL, serta cara menjalankan migrasi dan seeder untuk proyek Sistem Informasi Akademik (SIAKAD).

---

## 1. Ringkasan Arsitektur Database

Skema database mengimplementasikan **13 entitas** berdasarkan SRS Sistem Akademik v1.0 ditambah entitas **`fakultas`** sesuai Ketentuan Tugas Rancang PBP 2026:

1. `users` (`USER`) — Akun autentikasi & peran (`admin`, `dosen`, `mahasiswa`)
2. `fakultas` (`FAKULTAS`) — Fakultas sebagai induk program studi
3. `prodi` (`PRODI`) — Program studi (terhubung N:1 ke `fakultas`)
3. `mahasiswa` (`MAHASISWA`) — Profil mahasiswa (terhubung 1:1 ke `users`)
4. `dosen` (`DOSEN`) — Profil dosen (terhubung 1:1 ke `users`)
5. `matakuliah` (`MATAKULIAH`) — Daftar mata kuliah per prodi
6. `periode` (`PERIODE`) — Periode akademik dan rentang jadwal KRS
7. `kelas` (`KELAS`) — Kelas perkuliahan per periode
8. `krs` (`KRS`) — Header Kartu Rencana Studi mahasiswa per periode
9. `krs_detail` (`KRS_DETAIL`) — Rincian kelas yang diambil/dibatalkan pada KRS
10. `pertemuan` (`PERTEMUAN`) — Daftar pertemuan per kelas
11. `absensi` (`ABSENSI`) — Status kehadiran peserta per pertemuan
12. `nilai` (`NILAI`) — Nilai tugas, UTS, UAS, akhir, huruf, dan bobot mutu
13. `skala_nilai` (`SKALA_NILAI`) — Tabel acuan konversi nilai angka ke huruf & bobot mutu

### Keputusan Desain Utama
- **Proteksi Hapus Data Master (`BR-10`):** Seluruh Foreign Key menggunakan `ON DELETE RESTRICT` (`restrictOnDelete()`).
- **Keamanan Password (`NFR-01`):** Password tidak pernah disimpan sebagai teks biasa; model `User` menggunakan cast `'password' => 'hashed'` dan seeder menggunakan `Hash::make(...)`.
- **Ketepatan Numerik Nilai:** Kolom nilai dan bobot mutu menggunakan `DECIMAL(5,2)` / `DECIMAL(3,2)` (bukan `FLOAT`) agar pencocokan rentang pada `skala_nilai` bebas galat pembulatan.
- **Enum Fleksibel:** Kolom `role`, `semester`, dan `status` menggunakan `VARCHAR(20)` disertai PostgreSQL `CHECK` constraint agar aman dimodifikasi lewat migration.
- **Drop & Ambil Ulang Mata Kuliah (`BR-05`, `BR-06`, `UC-M02`):** `krs_detail` memakai *partial unique index* pada `(id_krs, id_matakuliah) WHERE status <> 'batal'`. Pembatalan (`status = 'batal'`) tidak menghapus baris, sekaligus mengizinkan pengambilan ulang di kelas lain untuk mata kuliah yang sama.
- **Integritas Lintas Tabel PostgreSQL:** Migration `2026_12_03_000013_create_postgresql_integrity_triggers.php` menambahkan fungsi & trigger PL/pgSQL untuk aturan lintas tabel.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o| mahasiswa : "punya akun (1:0..1)"
    users ||--o| dosen : "punya akun (1:0..1)"
    fakultas ||--o{ prodi : "menaungi (1:N)"
    prodi ||--o{ mahasiswa : "menaungi (1:N)"
    prodi ||--o{ matakuliah : "memiliki (1:N)"
    mahasiswa ||--o{ krs : "mengisi (1:N)"
    periode ||--o{ krs : "untuk (1:N)"
    periode ||--o{ kelas : "berlangsung di (1:N)"
    matakuliah ||--o{ kelas : "dibuka jadi (1:N)"
    dosen ||--o{ kelas : "mengampu (1:N)"
    krs ||--o{ krs_detail : "berisi (1:N)"
    kelas ||--o{ krs_detail : "diambil di (1:N)"
    matakuliah ||--o{ krs_detail : "tercatat (1:N)"
    kelas ||--o{ pertemuan : "memiliki (1:N)"
    krs_detail ||--o{ absensi : "dicatat (1:N)"
    pertemuan ||--o{ absensi : "dicatat di (1:N)"
    krs_detail ||--o| nilai : "memiliki (1:0..1)"

    users {
        bigint id_user PK
        varchar username UK
        varchar password
        varchar role
    }
    fakultas {
        bigint id PK
        varchar kode_fakultas UK
        varchar nama_fakultas
    }
    prodi {
        bigint id_prodi PK
        bigint fakultas_id FK
        varchar kode_prodi UK
        varchar nama_prodi
    }
    mahasiswa {
        bigint id_mahasiswa PK
        bigint id_user FK, UK
        bigint id_prodi FK
        varchar nim UK
        varchar nama
    }
    dosen {
        bigint id_dosen PK
        bigint id_user FK, UK
        varchar nidn UK
        varchar nama
    }
    matakuliah {
        bigint id_matakuliah PK
        bigint id_prodi FK
        varchar kode_matakuliah UK
        varchar nama_matakuliah
        smallint sks
        smallint semester_standar
    }
    periode {
        bigint id_periode PK
        varchar tahun_ajaran
        varchar semester
        boolean status_aktif
        smallint max_sks
        timestamp krs_buka
        timestamp krs_tutup
    }
    kelas {
        bigint id_kelas PK
        bigint id_matakuliah FK
        bigint id_dosen FK
        bigint id_periode FK
        varchar nama_kelas
        varchar hari
        time jam_mulai
        time jam_selesai
        varchar ruangan
        integer kuota
        integer jumlah_terisi
    }
    krs {
        bigint id_krs PK
        bigint id_mahasiswa FK
        bigint id_periode FK
        smallint total_sks
    }
    krs_detail {
        bigint id_krs_detail PK
        bigint id_krs FK
        bigint id_kelas FK
        bigint id_matakuliah FK
        timestamp tanggal_ambil
        varchar status
        timestamp tanggal_batal
    }
    pertemuan {
        bigint id_pertemuan PK
        bigint id_kelas FK
        smallint pertemuan_ke
        date tanggal
    }
    absensi {
        bigint id_absensi PK
        bigint id_krs_detail FK
        bigint id_pertemuan FK
        varchar status
    }
    nilai {
        bigint id_nilai PK
        bigint id_krs_detail FK, UK
        numeric nilai_tugas
        numeric nilai_uts
        numeric nilai_uas
        numeric nilai_akhir
        varchar nilai_huruf
        numeric bobot_mutu
    }
    skala_nilai {
        bigint id_skala PK
        numeric nilai_min
        numeric nilai_max
        varchar nilai_huruf UK
        numeric bobot_mutu
    }
```

---

## 3. Struktur Tabel & Constraint

| Tabel | Primary Key | Foreign Key (`ON DELETE RESTRICT`) | Unique & Partial Index | Check / Trigger Utama |
|---|---|---|---|---|
| `users` | `id_user` | — | `UNIQUE (username)` | `role IN ('admin','dosen','mahasiswa')` |
| `fakultas` | `id` | — | `UNIQUE (kode_fakultas)` | — |
| `prodi` | `id_prodi` | `fakultas_id -> fakultas(id)` | `UNIQUE (kode_prodi)` | — |
| `mahasiswa` | `id_mahasiswa` | `id_user -> users`, `id_prodi -> prodi` | `UNIQUE (id_user)`, `UNIQUE (nim)` | — |
| `dosen` | `id_dosen` | `id_user -> users` | `UNIQUE (id_user)`, `UNIQUE (nidn)` | — |
| `matakuliah` | `id_matakuliah` | `id_prodi -> prodi` | `UNIQUE (kode_matakuliah)` | `sks > 0`, `semester_standar > 0` |
| `periode` | `id_periode` | — | `UNIQUE (tahun_ajaran, semester)`, Partial `UNIQUE (status_aktif) WHERE status_aktif = true` | `semester IN ('ganjil','genap','antara')`, `max_sks > 0`, `krs_tutup > krs_buka` |
| `kelas` | `id_kelas` | `id_matakuliah -> matakuliah`, `id_dosen -> dosen`, `id_periode -> periode` | `UNIQUE (id_matakuliah, id_periode, nama_kelas)`, `UNIQUE (id_kelas, id_matakuliah)` | `jam_selesai > jam_mulai`, `kuota > 0`, `0 <= jumlah_terisi <= kuota` |
| `krs` | `id_krs` | `id_mahasiswa -> mahasiswa`, `id_periode -> periode` | `UNIQUE (id_mahasiswa, id_periode)` | `total_sks >= 0`, Trigger `total_sks <= periode.max_sks` |
| `krs_detail` | `id_krs_detail` | `id_krs -> krs`, `id_kelas -> kelas`, `id_matakuliah -> matakuliah`, Composite `(id_kelas, id_matakuliah) -> kelas` | Partial `UNIQUE (id_krs, id_matakuliah) WHERE status <> 'batal'` | `status IN ('aktif','batal')`, `tanggal_batal IS NULL` jika bukan `batal`, Trigger kecocokan `periode` |
| `pertemuan` | `id_pertemuan` | `id_kelas -> kelas` | `UNIQUE (id_kelas, pertemuan_ke)` | `pertemuan_ke > 0` |
| `absensi` | `id_absensi` | `id_krs_detail -> krs_detail`, `id_pertemuan -> pertemuan` | `UNIQUE (id_krs_detail, id_pertemuan)` | `status IN ('hadir','izin','sakit','alpha')`, Trigger peserta aktif & kelas pertemuan cocok |
| `nilai` | `id_nilai` | `id_krs_detail -> krs_detail` | `UNIQUE (id_krs_detail)` | Komponen `0..100`, `bobot_mutu >= 0`, Trigger peserta aktif |
| `skala_nilai` | `id_skala` | — | `UNIQUE (nilai_huruf)` | `0 <= nilai_min <= nilai_max <= 100`, `bobot_mutu >= 0`, Trigger anti-overlap rentang |

---

## 4. Daftar File Database & Model

### Migrations (`backend/database/migrations/`)
- `0001_01_01_000000_create_users_table.php`
- `2026_12_03_000001_create_prodi_table.php`
- `2026_12_03_000002_create_mahasiswa_table.php`
- `2026_12_03_000003_create_dosen_table.php`
- `2026_12_03_000004_create_matakuliah_table.php`
- `2026_12_03_000005_create_periode_table.php`
- `2026_12_03_000006_create_kelas_table.php`
- `2026_12_03_000007_create_krs_table.php`
- `2026_12_03_000008_create_krs_detail_table.php`
- `2026_12_03_000009_create_pertemuan_table.php`
- `2026_12_03_000010_create_absensi_table.php`
- `2026_12_03_000011_create_nilai_table.php`
- `2026_12_03_000012_create_skala_nilai_table.php`
- `2026_12_03_000013_create_postgresql_integrity_triggers.php`
- `2026_12_03_000014_create_fakultas_table.php`
- `2026_12_03_000015_add_fakultas_id_to_prodi_table.php`

### Eloquent Models (`backend/app/Models/`)
- `User`, `Fakultas`, `Prodi`, `Mahasiswa`, `Dosen`, `Matakuliah`, `Periode`, `Kelas`, `Krs`, `KrsDetail`, `Pertemuan`, `Absensi`, `Nilai`, `SkalaNilai`

### Seeders (`backend/database/seeders/`)
- `DatabaseSeeder.php` (memanggil seluruh seeder di bawah)
- `SkalaNilaiSeeder.php` (skala `A` s.d. `E`)
- `FakultasSeeder.php` (`FTI`, `FEB`)
- `ProdiSeeder.php` (`TI`, `SI` terhubung ke `FTI`)
- `PeriodeSeeder.php` (`2025/2026` genap non-aktif, `2026/2027` ganjil aktif)
- `AkademikSampleSeeder.php` (akun contoh Admin, Dosen, Mahasiswa, Mata Kuliah, Kelas, KRS, Pertemuan, Absensi, Nilai)

#### Akun Contoh Hasil Seeder (Lingkungan Development)
| Role | Username | Password (dev) | Keterangan |
|---|---|---|---|
| `admin` | `admin` | `Admin123!` | Pengelola data master |
| `dosen` | `dosen1` | `Dosen123!` | Dr. Andi Pratama, M.Kom. (`0612058801`) |
| `dosen` | `dosen2` | `Dosen123!` | Siti Rahmawati, M.T. (`0624099002`) |
| `mahasiswa` | `672024045` | `Mahasiswa123!` | Gerry Septiyanto (`TI`) |
| `mahasiswa` | `672024037` | `Mahasiswa123!` | Sam Adriano Pane (`TI`) |
| `mahasiswa` | `672024054` | `Mahasiswa123!` | Anindita Aulya Khaerani (`SI`) |

---

## 5. Cara Menjalankan di PostgreSQL

1. **Siapkan database PostgreSQL kosong** (misalnya via `psql` atau pgAdmin):
   ```sql
   CREATE DATABASE siakad;
   ```
2. **Konfigurasi file `.env` di folder `backend/`** (sesuaikan kredensial lokal masing-masing, jangan commit `.env` ke Git):
   ```env
   DB_CONNECTION=pgsql
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_DATABASE=siakad
   DB_USERNAME=postgres
   DB_PASSWORD=password_anda
   ```
3. **Pastikan ekstensi PHP PostgreSQL aktif** (`pdo_pgsql` dan `pgsql` sudah aktif di `php -m`).
4. **Jalankan migration dan seeder** dari folder `backend/`:
   ```bash
   php artisan migrate:fresh --seed
   ```
5. **Verifikasi status migrasi & tabel PostgreSQL:**
   ```bash
   php artisan migrate:status
   psql -U postgres -d siakad -c "\dt"
   ```
6. **Uji rollback dan migrasi ulang (opsional):**
   ```bash
   php artisan migrate:rollback
   php artisan migrate --seed
   ```
