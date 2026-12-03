# Frontend SIAKAD — Sistem Informasi Akademik

Aplikasi antarmuka web **Sistem Informasi Akademik (SIAKAD)** berbasis **React + Vite (JavaScript)** yang dirancang untuk terintegrasi dengan **Laravel REST API + Laravel Sanctum**.

## Teknologi
- **Library**: React 19
- **Build Tool**: Vite
- **Routing**: React Router (`react-router-dom`)
- **HTTP Client**: Axios (dengan interceptor Laravel Sanctum & penanganan error global)
- **Ikon**: Lucide React (`lucide-react`)
- **Styling**: Modular CSS dengan CSS Variables (`src/styles/`)

## Struktur Folder
```text
frontend/
├── .env.example              # Contoh konfigurasi environment
├── src/
│   ├── config/
│   │   ├── env.js            # Pembacaan konfigurasi environment
│   │   ├── endpoints.js      # Daftar path endpoint REST API backend
│   │   └── navigation.js     # Definisi menu sidebar & role
│   ├── styles/               # Design system & layout responsif
│   ├── services/             # Axios client & layanan API per domain
│   ├── mocks/                # [SEMENTARA] Mock data & adapter untuk pengembangan sebelum API backend siap
│   ├── contexts/             # AuthContext & ToastContext
│   ├── hooks/                # Hook reusable (useAuth, useToast, useCrudResource, useDosenClassSelection)
│   ├── utils/                # Error handler, formatter, dan validator
│   ├── components/
│   │   ├── common/           # DataTable, Modal, ConfirmDialog, StatCard, FormField, StatusBadge, dll.
│   │   └── layout/           # DashboardLayout, Sidebar, Navbar, PageHeader
│   ├── routes/               # AppRouter, ProtectedRoute, RoleRoute
│   └── pages/
│       ├── common/           # Login, Akses Ditolak (403), Tidak Ditemukan (404)
│       ├── admin/            # 10 halaman manajemen Admin
│       ├── mahasiswa/        # 9 halaman portal Mahasiswa
│       └── dosen/            # 6 halaman portal Dosen
```

## Cara Instalasi & Menjalankan

1. **Masuk ke direktori `frontend`**
   ```bash
   cd frontend
   ```

2. **Pasang dependensi**
   ```bash
   npm install
   ```

3. **Siapkan file environment**
   Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   Konfigurasi variabel di `.env`:
   - `VITE_API_BASE_URL`: URL dasar API Laravel (contoh: `http://localhost:8000/api`)
   - `VITE_SANCTUM_BASE_URL`: URL dasar server Laravel untuk `/sanctum/csrf-cookie` (contoh: `http://localhost:8000`)
   - `VITE_AUTH_MODE`: `token` (Bearer Token) atau `cookie` (SPA Cookie)
   - `VITE_USE_MOCK_API`:
     - `true` = menggunakan **mock data sementara** di `src/mocks/` (berguna sebelum endpoint backend tersedia)
     - `false` = mengirim request langsung ke REST API Laravel backend

4. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```

5. **Build untuk produksi**
   ```bash
   npm run build
   ```

## Akun Uji (Saat `VITE_USE_MOCK_API=true`)
Password untuk seluruh akun uji adalah `password123`:
- **Admin**: username `admin`
- **Mahasiswa**: username `672024045`
- **Dosen**: username `0612058901`

## Integrasi ke Backend Laravel
Ketika backend sudah menyediakan REST API & dokumentasi endpoint:
1. Periksa dan sesuaikan daftar path pada `src/config/endpoints.js` agar sesuai dengan dokumentasi backend.
2. Ubah `VITE_USE_MOCK_API=false` dan arahkan `VITE_API_BASE_URL` ke server Laravel pada file `.env`.
3. Pastikan CORS dan Laravel Sanctum pada backend mengizinkan origin frontend (misal `http://localhost:5173`).
