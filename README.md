# SITUAH — Sistem Informasi Terpadu untuk Analisis dan Pengelolaan Data

<p align="center">
  <strong>Web Kominfo — Pemerintah Kota Dumai</strong><br/>
  Sistem pengelolaan data wilayah, integrasi data sektoral, analisis K-Means &amp; WSM, serta penyajian insight dan rekomendasi kebijakan berbasis web.
</p>

---

## Tentang Project

**SITUAH (Sistem Informasi Terpadu untuk Analisis dan Pengelolaan Data)** merupakan aplikasi berbasis web yang dikembangkan untuk mendukung pengelolaan, pemetaan, dan analisis data lintas sektor pada lingkungan Dinas Komunikasi dan Informatika Kota Dumai.

Aplikasi ini dirancang dengan arsitektur terpisah antara frontend (React + Vite) dan backend (Django REST Framework) yang terhubung ke database PostgreSQL di Supabase. Sistem mendukung alur kerja penuh mulai dari unggah atau input data baru (**Pengolahan Data**), penjelajahan dan ekspor data (**Data Table**), pemodelan statistik &amp; klaster wilayah (**Analisis Data**), ringkasan temuan (**Insight**), penyusunan tindak lanjut (**Rekomendasi Kebijakan**), hingga penerbitan dokumen (**Laporan**), jejak audit (**Riwayat**), dan pemantauan telemetri (**Log Sistem**).

---

## Teknologi yang Digunakan

### Frontend
- React 18 &amp; Vite 6 (dengan route-level `React.lazy()` code splitting &amp; `manualChunks`)
- JavaScript &amp; Tailwind CSS
- React Router v6
- TanStack React Query &amp; Zustand
- Axios (Session &amp; CSRF Cookie authentication)
- Chart.js (`react-chartjs-2`) &amp; Leaflet (`react-leaflet`)
- React Hook Form, Zod, React Dropzone, Lucide React
- Vitest &amp; Testing Library

### Backend &amp; Analitik Data
- Python 3.12
- Django 6.1 &amp; Django REST Framework
- Django CORS Headers
- Pandas, NumPy, SciPy, Scikit-learn, Joblib (Model K-Means `D-Residual K2`, korelasi, outlier detection, Weighted Sum Model / WSM)
- OpenPyXL (Ekspor Excel `.xlsx`)

### Database
- PostgreSQL (Supabase) dengan Row Level Security (RLS) aktif pada seluruh tabel `public`

### Development Tools
- Visual Studio Code
- Git &amp; GitHub
- Postman

---

## Arsitektur Project

```text
Web-Kominfo/
│
├── backend/
│   ├── analysis/            # API analisis overview & 5 pertanyaan penelitian (P1-P5)
│   ├── authentication/      # Login, session, CSRF, role & manajemen pengguna
│   ├── config/              # Settings, URLs, middleware (keamanan & log sistem), throttling
│   ├── dashboard/           # Ringkasan dashboard, peta GeoJSON, insight, rekomendasi, laporan, riwayat & log sistem
│   ├── data_management/     # Manajemen wilayah, kategori, pengolahan upload/manual CSV/Excel, dan data table
│   ├── ml_models/           # Engine K-Means (D-Residual K2), korelasi, WSM, outlier & gap pendidikan
│   ├── prediction/          # Data adapter PostgreSQL & layanan prediksi kesiapan/klaster
│   ├── templates/           # Template utilitas internal
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   │   └── geo/             # GeoJSON batas 7 kecamatan Kota Dumai
│   ├── src/
│   │   ├── api/             # Client Axios & definisi endpoint tiap modul
│   │   ├── components/      # Komponen UI, chart, peta choropleth, dan layout
│   │   ├── config/          # Konfigurasi institusi & aplikasi
│   │   ├── features/        # Halaman fitur (auth, dashboard, data-processing, data-table, categories, analysis, insight, recommendations, reports, activity, admin)
│   │   ├── mocks/           # MSW handlers untuk pengujian frontend
│   │   ├── routes/          # Routing berbasis role & lazy loading
│   │   ├── store/           # State autentikasi & UI (Zustand)
│   │   ├── test/            # Unit test Vitest
│   │   └── utils/           # Formatter & utilitas bersama
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## Modul Aplikasi

Seluruh modul frontend telah terhubung ke endpoint backend Django dan database PostgreSQL Supabase:

| Modul | Akses Role | Keterangan |
|---|---|---|
| **Authentication &amp; Users** | Semua / Admin | Autentikasi berbasis session + CSRF cookie, proteksi brute-force, serta CRUD pengguna &amp; role (`Admin`, `Operator`, `Viewer`). |
| **Dashboard** | Semua Role | KPI kependudukan, tenaga kerja, kesehatan &amp; pendidikan SD–SMP, tren pertumbuhan, korelasi lintas sektor, peta choropleth WSM 7 kecamatan, serta ringkasan klaster AI K-Means. |
| **Pengolahan Data** | Admin &amp; Operator | Unggah CSV/Excel, validasi &amp; pencocokan skema otomatis, pratinjau berkas, input data manual, sinkronisasi SIDATIN, serta propagasi ke tabel database &amp; rekomendasi. |
| **Data Table** | Semua Role | Tabel interaktif seluruh dataset (`Pendidikan`, `Kesehatan`, `Sosial`, `Kependudukan` termasuk `status_pernikahan`), pencarian, filter tahun, dan ekspor `.xlsx`. |
| **Categories** | Admin &amp; Operator | Pengelolaan kategori rumpun data sektoral. |
| **Analysis** | Admin &amp; Operator | Visualisasi hasil korelasi, klaster K-Means (`C1`/`C2`), WSM, deteksi outlier, dan matriks 5 pertanyaan analitik (`P1`–`P5`). |
| **Insight** | Semua Role | Ringkasan eksekutif klaster AI (`KMEANS_D_RESIDUAL_K2`), perbandingan indikator lintas klaster, temuan sektoral, dan grafik tren. |
| **Recommendations** | Semua Role | Rekomendasi kebijakan lintas sektor (`Kemiskinan`, `Ketenagakerjaan`, `Pendidikan`, `Infrastruktur`, `Kesehatan`, `Kependudukan`, `Sosial`) termasuk rincian daftar sekolah SD–SMP beserta persentase kerusakan ruang kelas pada kategori Infrastruktur. |
| **Reports** | Semua Role | Generator &amp; arsip laporan resmi ber-kop Pemerintah Kota Dumai yang mensintesis metrik riil dari Supabase ke format `PDF` (teks), `Excel` (`.csv`), dan `Word` (`.doc`). |
| **Activity (Riwayat)** | Semua Role | Jejak audit aktivitas SPBE otomatis untuk aksi login, pengolahan data, perubahan status rekomendasi, kategori, pengguna, dan laporan. |
| **System Logs &amp; Settings** | Admin | Monitoring real-time request API &amp; latensi, jumlah koneksi PostgreSQL aktif, jumlah core CPU, serta pemakaian memori proses Django vs sistem host. |

---

## Keamanan &amp; Optimasi Sistem

### Keamanan Backend &amp; Database
- **Supabase RLS &amp; Privilege Lockdown**: Seluruh 29 tabel pada schema `public` telah mengaktifkan **Row Level Security (RLS)**, seluruh hak akses role Data API publik (`anon` &amp; `authenticated`) dicabut (`REVOKE ALL`), dan default privileges dikunci agar tabel baru tidak terekspos ke Data API publik.
- **API Access Control**: Default permission DRF menggunakan `IsAuthenticated` dengan `SessionAuthentication` dan pembatasan role (`Admin`, `Operator`, `Viewer`).
- **Rate Limiting &amp; Brute-Force Protection**: Pembatasan request global DRF (`60/minute` anon, `300/minute` user) serta pembatasan percobaan gagal pada `/api/auth/login` (HTTP `429`) dan `/api/auth/forgot-password`.
- **Security Headers &amp; Cookie**: `SESSION_COOKIE_HTTPONLY`, `SameSite=Lax`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cache-Control: no-store` pada endpoint auth/user, serta opsi SSL/HSTS untuk deployment produksi.

### Optimasi Performa
- **Backend**: `GZipMiddleware`, caching in-memory (`LocMemCache`) untuk payload analitik/dashboard/rekomendasi/laporan/riwayat, persistent PostgreSQL connection pooling (`CONN_MAX_AGE=300` + `CONN_HEALTH_CHECKS=True`), single-query CTE untuk data wilayah, serta pencatatan `SystemLog` asinkron melalui worker thread agar tidak menambah latensi request HTTP.
- **Frontend**: Route-level `React.lazy()` + `<Suspense>` dan pemisahan vendor chunk (`manualChunks` pada `vite.config.js`), memangkas entry bundle awal dari ~`1.079 kB` menjadi ~`167 kB`.

---

## API Backend

Endpoint utama yang tersedia pada server backend:

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/` | Health check API backend |
| GET / POST | `/api/auth/csrf`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/forgot-password` | Autentikasi session, CSRF cookie, dan reset password |
| GET / POST / PATCH / DELETE | `/api/users/`, `/api/users/<id>/` | Manajemen pengguna (khusus Admin) |
| GET | `/api/dashboard/summary`, `/api/dashboard/trend`, `/api/dashboard/correlation`, `/api/dashboard/top-insight`, `/api/dashboard/recommendations`, `/api/dashboard/map` | Data ringkasan, grafik tren, korelasi, dan peta WSM dashboard |
| GET | `/api/geo/kecamatan` | GeoJSON batas 7 kecamatan Kota Dumai |
| GET / POST / DELETE | `/api/datasets/*`, `/api/categories/*`, `/api/wilayah/`, `/api/import/wilayah/` | Pengolahan dataset CSV/Excel, input manual, kategori, dan wilayah |
| GET | `/api/data/datasets/`, `/api/data/table/`, `/api/data/export/` | Daftar dataset, tabel sektoral, dan ekspor `.xlsx` |
| GET | `/api/analysis/overview/`, `/api/analysis/readiness/` | Overview analisis multivariat &amp; 5 pertanyaan (`P1`–`P5`) |
| GET | `/api/prediction/readiness/`, `/api/prediction/cluster/` | Kesiapan dan hasil klaster K-Means |
| GET | `/api/insights/` | Ringkasan insight klaster AI &amp; temuan sektoral |
| GET / POST / PATCH / DELETE | `/api/recommendations/`, `/api/recommendations/generate/`, `/api/recommendations/<id>/` | Daftar, generator lintas sektor (termasuk detail sekolah SD–SMP), dan tindak lanjut rekomendasi |
| GET / POST | `/api/reports/`, `/api/reports/summary`, `/api/reports/chart`, `/api/reports/<id>/download` | Pembuatan, pratinjau, ringkasan, dan unduhan laporan |
| GET | `/api/activity-logs/` | Log audit riwayat aktivitas pengguna |
| GET / DELETE | `/api/system-logs/` | Log sistem &amp; telemetri server (khusus Admin) |

---

## Konfigurasi dan Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/umarshahab/backend-project.git
cd backend-project
```

### 2. Menjalankan Backend

Masuk ke direktori backend dan aktifkan virtual environment:

**Windows PowerShell**

```powershell
..\venv312\Scripts\Activate.ps1
```

Instal dependensi sesuai `backend/requirements.txt`:

```bash
pip install -r backend/requirements.txt
```

Pastikan `backend/.env` sudah terkonfigurasi (`SECRET_KEY`, `DEBUG`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`), lalu jalankan migrasi dan server Django:

```bash
python backend/manage.py migrate
python backend/manage.py runserver 127.0.0.1:8000
```

Backend berjalan pada `http://127.0.0.1:8000`.

### 3. Menjalankan Frontend

Buka terminal baru, masuk ke direktori `frontend`, lalu instal dependensi:

```bash
cd frontend
npm install
```

Konfigurasi `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_USE_MOCK=false
VITE_BASE_PATH=/
VITE_ROUTER_MODE=browser
```

Jalankan development server:

```bash
npm run dev -- --host localhost --port 5173
```

Frontend berjalan pada `http://localhost:5173`.

---

## Progress Pengembangan

**Pembaruan terakhir: 3 Desember 2026**

| Bagian | Status |
|---|---|
| Struktur frontend React &amp; lazy-load code splitting | Selesai &amp; teroptimasi |
| Struktur backend Django (terstruktur &amp; bersih) | Selesai |
| Integrasi PostgreSQL Supabase + RLS &amp; revoke `anon`/`authenticated` | Selesai &amp; diamankan |
| Autentikasi session + CSRF, manajemen pengguna &amp; rate limit login | Selesai |
| Pengolahan Data (upload CSV/Excel, input manual, sinkronisasi) &amp; Kategori | Selesai |
| Data Table (Pendidikan, Kesehatan, Sosial, Kependudukan incl. `status_pernikahan`, ekspor `.xlsx`) | Selesai |
| Dashboard (KPI, tenaga kerja, grafik tren, peta choropleth GeoJSON + WSM) | Selesai |
| Modul Analisis (5 pertanyaan detail `P1`–`P5`, korelasi, K-Means, WSM, outlier) | Selesai |
| Modul Insight &amp; Rekomendasi (termasuk daftar sekolah SD–SMP &amp; `%` kerusakan di Infrastruktur) | Selesai |
| Modul Laporan, Riwayat Aktivitas (Audit), &amp; Log Sistem (telemetri real-time) | Selesai |
| Pengujian unit backend (`15 test OK`), lint &amp; production build frontend | Terverifikasi |

---

## Repository

GitHub: [umarshahab/backend-project](https://github.com/umarshahab/backend-project)

---

<p align="center">
  Developed for <strong>Dinas Komunikasi dan Informatika Kota Dumai</strong>
  <br/>
  <sub>SITUAH — Web Kominfo</sub>
</p>
