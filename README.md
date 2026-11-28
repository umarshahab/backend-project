# SITUAH — Sistem Informasi Terpadu untuk Analisis dan Pengelolaan Data

<p align="center">
  <strong>Web Kominfo — Pemerintah Kota Dumai</strong><br/>
  Sistem pengelolaan data wilayah, integrasi data, analisis, dan penyajian informasi berbasis web.
</p>

---

## Tentang Project

**SITUAH (Sistem Informasi Terpadu untuk Analisis dan Pengelolaan Data)** merupakan aplikasi berbasis web yang dikembangkan untuk mendukung pengelolaan dan pemanfaatan data pada lingkungan Dinas Komunikasi dan Informatika Kota Dumai.

Aplikasi ini dirancang untuk mengintegrasikan data dari berbagai sumber, melakukan proses pengolahan dan validasi data, serta menyediakan struktur modul untuk analisis dan penyajian informasi melalui dashboard.

Pengembangan dilakukan dengan memisahkan frontend dan backend agar pengelolaan sistem lebih terstruktur dan mudah dikembangkan.

## Teknologi yang Digunakan

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Zustand
- Axios
- Recharts

### Backend
- Python
- Django
- Django REST Framework
- Django CORS Headers

### Database
- PostgreSQL
- Supabase

### Development Tools
- Visual Studio Code
- Git & GitHub
- Postman

## Arsitektur Project

```text
Web-Kominfo/
│
├── backend/
│   ├── config/
│   ├── data_management/
│   ├── prediction/
│   ├── manage.py
│   └── ...
│
├── frontend/
│   ├── public/
│   │   └── geo/
│   │
│   ├── scripts/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── charts/
│   │   │   ├── layout/
│   │   │   ├── map/
│   │   │   └── ui/
│   │   │
│   │   ├── config/
│   │   ├── features/
│   │   ├── mocks/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── store/
│   │   ├── test/
│   │   └── utils/
│   │
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## Modul Aplikasi

Struktur frontend telah dikembangkan dengan beberapa kelompok modul:

| Modul | Keterangan |
|---|---|
| Authentication | Halaman login dan pengelolaan autentikasi |
| Dashboard | Penyajian ringkasan informasi |
| Data Processing | Pengolahan dan pemrosesan dataset |
| Data Table | Penyajian data dalam bentuk tabel |
| Categories | Pengelolaan kategori data |
| Analysis | Modul analisis data |
| Insight | Penyajian informasi dan insight |
| Recommendations | Struktur modul rekomendasi |
| Reports | Modul laporan |
| Activity | Aktivitas sistem |
| Admin | Pengelolaan pengguna dan pengaturan sistem |

Ketersediaan file dan komponen frontend tidak selalu berarti seluruh fungsi telah terintegrasi dengan backend. Integrasi masing-masing modul dilakukan secara bertahap.

## Fitur dan Implementasi

### 1. Pengelolaan Data Wilayah
- Pengambilan data wilayah melalui REST API.
- Penyajian data wilayah berdasarkan struktur administrasi.
- Penggunaan kode wilayah sebagai identitas data.

### 2. Import Data
- Import data melalui file CSV.
- Validasi data sebelum dimasukkan ke database.
- Pemeriksaan struktur dan relasi data wilayah.
- Mendukung proses penyimpanan data secara bulk.

### 3. Integrasi Database
- Menggunakan PostgreSQL melalui Supabase.
- Integrasi backend Django dengan database.
- Pengelolaan data melalui aplikasi backend.

### 4. Dashboard dan Autentikasi
- Pengembangan halaman login.
- Integrasi frontend dengan endpoint backend.
- Pengembangan dashboard sebagai pusat penyajian informasi.

### 5. Analisis dan Pengolahan Data
- Penyediaan struktur modul analisis.
- Pengembangan visualisasi data.
- Persiapan integrasi proses prediksi dan rekomendasi.

## API Backend

Endpoint yang telah dikembangkan atau digunakan dalam project:

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/` | Halaman utama backend |
| POST | `/auth/login` | Autentikasi pengguna |
| GET | `/api/wilayah/` | Mengambil data wilayah |
| POST | `/api/import/wilayah/` | Import data wilayah |
| GET/POST | `/api/prediction/` | Endpoint modul prediksi |

Ketersediaan dan metode setiap endpoint mengikuti implementasi backend yang sedang berjalan.

## Konfigurasi dan Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/umarshahab/backend-project.git
cd backend-project
```

### 2. Menjalankan Backend

Masuk ke direktori backend:

```bash
cd backend
```

Aktifkan virtual environment:

**Windows PowerShell**

```powershell
..\venv\Scripts\Activate.ps1
```

Instal dependensi sesuai file requirements project:

```bash
pip install -r requirements.txt
```

Jalankan migrasi database:

```bash
python manage.py migrate
```

Jalankan server Django:

```bash
python manage.py runserver
```

Backend berjalan pada:

```text
http://127.0.0.1:8000
```

### 3. Menjalankan Frontend

Buka terminal baru, kemudian masuk ke direktori frontend:

```bash
cd frontend
```

Instal dependensi:

```bash
npm install
```

Buat file `.env` berdasarkan konfigurasi lokal:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK=false
```

Jalankan development server:

```bash
npm run dev
```

Frontend berjalan pada:

```text
http://localhost:5173
```

## Progress Pengembangan

**Pembaruan terakhir: 28 November 2026**

| Bagian | Progress |
|---|---|
| Struktur frontend React | Tersedia dan telah dipulihkan |
| Struktur backend Django | Tersedia |
| Integrasi PostgreSQL Supabase | Telah dikembangkan |
| API data wilayah | Telah dikembangkan |
| Import CSV data wilayah | Telah dikembangkan |
| Autentikasi login | Dalam pengembangan dan pengujian |
| Dashboard | Telah ditampilkan dan dikembangkan |
| Modul analisis | Pengembangan bertahap |
| Modul prediksi | Menunggu penyempurnaan integrasi model |
| Modul rekomendasi | Pengembangan bertahap |
| Pengujian keseluruhan sistem | Berjalan bertahap |

### Fokus Pengembangan Selanjutnya

- Menyempurnakan autentikasi dan pengelolaan sesi pengguna.
- Memastikan integrasi seluruh halaman frontend dengan REST API.
- Menyempurnakan penyajian data pada dashboard.
- Melanjutkan pengembangan pengolahan dan analisis data.
- Mengintegrasikan model prediksi.
- Melakukan pengujian fungsional dan integrasi sistem.

## Repository

GitHub: [umarshahab/backend-project](https://github.com/umarshahab/backend-project)

---

<p align="center">
  Developed for <strong>Dinas Komunikasi dan Informatika Kota Dumai</strong>
  <br/>
  <sub>SITUAH — Web Kominfo</sub>
</p>
