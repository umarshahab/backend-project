# SI TUAH – Frontend (Sistem Informasi Terpadu untuk Analitik dan Hasil)
### Dinas Komunikasi, Informatika, Statistik dan Persandian Kota Dumai

Frontend aplikasi analitik data sektoral Kota Dumai yang menyajikan dashboard eksekutif: tren, korelasi, top insight, rekomendasi kebijakan berbasis AI, peta sebaran GIS choropleth 7 kecamatan, serta modul pengelolaan data dan laporan untuk mendukung pengambilan keputusan pimpinan daerah.

---

## 1. Tech Stack

- **Framework**: React 18 + Vite (ESModules)
- **Routing**: React Router v6 (Mendukung mode `browser` dan `hash` lewat variabel lingkungan)
- **Styling**: Tailwind CSS (Token warna resmi SI TUAH: Primary `#2160A6`, Surface `#EFF4F9`, Card `#FFFFFF`, dll.)
- **Chart**: Chart.js & react-chartjs-2
- **Peta**: Leaflet & react-leaflet (GeoJSON 7 kecamatan Dumai)
- **State Global**: Zustand (Auth, Session, UI & Toasts)
- **Data Fetching**: TanStack Query (React Query) + Axios
- **Form & Validasi**: React Hook Form + Zod
- **Ikon**: Lucide React
- **Mock API**: MSW (Mock Service Worker) v2 dengan data dummy realistis
- **Pengujian**: Vitest + React Testing Library + Jest DOM
- **Linting & Code Quality**: ESLint 9 (Flat Config) + Prettier

---

## 2. Struktur Proyek

```text
frontend/
├── public/
│   ├── geo/
│   │   └── dumai-kecamatan.geojson   # Batas wilayah 7 kecamatan Dumai
│   └── mockServiceWorker.js          # Service worker untuk MSW
├── src/
│   ├── api/                          # Axios client, contracts.md & endpoint per modul
│   ├── components/
│   │   ├── layout/                   # AppLayout, Topbar, Sidebar, DumaiBrand
│   │   ├── ui/                       # Badge, Button, Card, Modal, Toast, Skeleton, etc.
│   │   ├── charts/                   # Komponen Chart.js
│   │   └── map/                      # MapChoropleth Leaflet
│   ├── features/
│   │   ├── auth/                     # LoginPage & recovery modal
│   │   ├── dashboard/                # Executive Dashboard
│   │   ├── data-processing/          # Upload berkas & progress
│   │   ├── categories/               # Manajemen Kategori Sektoral
│   │   ├── analysis/                 # Parameter analitik & visualisasi
│   │   ├── data-table/               # Tabel data sektoral & export Excel
│   │   ├── insight/                  # Analisis laporan & insight strategis
│   │   ├── recommendations/          # Rekomendasi kebijakan AI & tindakan
│   │   ├── reports/                  # Generator & repositori laporan
│   │   ├── activity/                 # Log aktivitas & audit trail
│   │   └── admin/                    # Pengguna, Log Sistem, Pengaturan
│   ├── mocks/                        # Handlers MSW, browser worker & data realistis
│   ├── routes/                       # Router config, ProtectedRoute, 403 Access Denied
│   ├── store/                        # Zustand store (useAuthStore, useUIStore)
│   ├── test/                         # Setup vitest & unit test suite
│   ├── utils/                        # Formatter angka & tanggal Indonesia, class merge
│   └── main.jsx                      # Bootstrap aplikasi & MSW loader
├── .env.example
├── .env
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## 3. Variabel Lingkungan (`.env`)

Tersedia file konfigurasi `.env.example`:

| Variabel | Default | Keterangan |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL relatif/absolut untuk API Django backend |
| `VITE_USE_MOCK` | `true` | Aktifkan `true` untuk MSW mock, `false` untuk API asli |
| `VITE_BASE_PATH` | `/` | Base public path (`/` untuk dev Vite, `/static/` untuk Django) |
| `VITE_ROUTER_MODE` | `browser` | Mode routing (`browser` untuk rute Django catch-all, `hash` untuk mode hash) |

---

## 4. Cara Menjalankan Proyek

### A. Instalasi Dependensi
```bash
# Dari root repositori
npm install --prefix frontend
# atau langsung di dalam folder frontend
cd frontend
npm install
```

### B. Menjalankan Server Pengembangan (Dev Server)
```bash
# Dari folder frontend
npm run dev
```
Aplikasi akan aktif di `http://localhost:5173`. MSW akan aktif otomatis mencegat pemanggilan `/api/*` dan menyajikan data mock realistis.

### C. Menjalankan Pengujian (Vitest)
```bash
npm run test
```

### D. Menjalankan Linting
```bash
npm run lint
```

---

## 5. Akun Pengujian Mock

Sistem menyediakan 3 akun pengujian dengan hak akses bertingkat:

| Role | Email | Password | Hak Akses |
|---|---|---|---|
| **Admin** | `admin@dumai.go.id` | `admin123` | Akses penuh seluruh menu termasuk Manajemen Pengguna, Log Sistem, & Pengaturan |
| **Operator** | `operator@dumai.go.id` | `operator123` | Akses Dashboard, Pengolahan Data, Kategori, Analisis Data, Data Table, Insight, Rekomendasi, Laporan, Riwayat |
| **Viewer** | `viewer@dumai.go.id` | `viewer123` | Akses Dashboard, Data Table, Insight, Rekomendasi, Laporan, Riwayat |

*Tips: Pada halaman Login dan menu Profil di Topbar terdapat fitur quick-switch role untuk mempermudah evaluasi UI.*

---

## 6. Integrasi dengan Backend Asli (Django REST Framework)

Ketika tim backend telah siap, beralih ke backend asli sangat mudah tanpa mengubah komponen:

1. Ubah variabel pada file `.env`:
   ```bash
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=/api
   ```
2. Jalankan backend Django di `http://localhost:8000`. Proxy Vite akan secara otomatis meneruskan setiap pemanggilan `/api/*` ke port `8000`.
3. Backend cukup menyesuaikan response dengan kontrak yang telah ditentukan di [`src/api/contracts.md`](src/api/contracts.md).

---

## 7. Build untuk Deployment Django

Untuk menghasilkan bundle produksi yang siap disajikan melalui Django template `index.html` dan direktori `static/`:

1. Atur `.env` untuk Django:
   ```bash
   VITE_BASE_PATH=/static/
   VITE_USE_MOCK=false
   ```
2. Jalankan build:
   ```bash
   npm run build
   ```
3. Folder `dist/` akan berisi:
   - `dist/index.html` → Disajikan oleh view Django.
   - `dist/assets/*` → Masuk ke direktori `static/` Django.
