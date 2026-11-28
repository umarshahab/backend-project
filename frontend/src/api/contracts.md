# Kontrak API SI TUAH (Frontend <-> Django REST Framework)

Dokumentasi spesifikasi endpoint REST API untuk integrasi backend Django REST Framework dengan frontend React SI TUAH Kota Dumai.

## 1. Aturan Umum

- **Base URL**: `/api/`
- **Format Payload**: JSON (kecuali upload berkas `multipart/form-data`)
- **Autentikasi**: Session Cookie + CSRF (`csrftoken` cookie -> header `X-CSRFToken`), `withCredentials: true`
- **Format Respon List**:
```json
{
  "count": 42,
  "next": "/api/resource/?page=2",
  "previous": null,
  "results": [ ... ]
}
```
- **Format Error Seragam**:
```json
{
  "detail": "Pesan deskripsi kesalahan",
  "errors": {
    "field_name": ["Kesalahan validasi field ini"]
  }
}
```

---

## 2. Modul Autentikasi

### `POST /api/auth/login`
- **Request Body**:
```json
{
  "email": "admin@dumai.go.id",
  "password": "password123"
}
```
- **Response 200 OK**:
```json
{
  "user": {
    "id": 1,
    "email": "admin@dumai.go.id",
    "name": "Admin SI TUAH",
    "role": "admin",
    "instansi": "Diskominfo Kota Dumai",
    "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin"
  },
  "detail": "Login berhasil"
}
```

### `POST /api/auth/logout`
- **Response 200 OK**:
```json
{ "detail": "Logout berhasil" }
```

### `GET /api/auth/me`
- **Response 200 OK**:
```json
{
  "id": 1,
  "email": "admin@dumai.go.id",
  "name": "Admin SI TUAH",
  "role": "admin",
  "instansi": "Diskominfo Kota Dumai",
  "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin"
}
```

### `POST /api/auth/forgot-password`
- **Request Body**: `{ "email": "user@dumai.go.id" }`
- **Response 200 OK**: `{ "detail": "Tautan pemulihan kata sandi telah dikirim ke email Anda" }`

---

## 3. Modul Dashboard Eksekutif

### `GET /api/dashboard/summary`
- **Response 200 OK**:
```json
{
  "kpi": [
    {
      "id": "kemiskinan",
      "title": "Kemiskinan",
      "value": "328.479",
      "unit": "Jiwa",
      "change": "-0,5%",
      "changeType": "positive",
      "changeLabel": "dari tahun lalu",
      "icon": "users",
      "color": "rose"
    },
    {
      "id": "pendidikan",
      "title": "Pendidikan",
      "value": "22.840",
      "unit": "Siswa",
      "change": "+2,1%",
      "changeType": "positive",
      "changeLabel": "dari tahun lalu",
      "icon": "book-open",
      "color": "blue"
    },
    {
      "id": "tenaga-kerja",
      "title": "Tenaga Kerja",
      "value": "7.2%",
      "unit": "Tingkat Pengangguran",
      "change": "-0,3%",
      "changeType": "positive",
      "changeLabel": "efisiensi pasar kerja",
      "icon": "briefcase",
      "color": "emerald"
    },
    {
      "id": "kesehatan",
      "title": "Kesehatan",
      "value": "7",
      "unit": "Kecamatan Terlayani",
      "change": "100%",
      "changeType": "neutral",
      "changeLabel": "cakupan faskes aktif",
      "icon": "heart",
      "color": "amber"
    }
  ]
}
```

### `GET /api/dashboard/trend`
- **Response 200 OK**:
```json
{
  "years": [2022, 2023, 2024, 2025],
  "series": [
    { "name": "Kemiskinan", "data": [115000, 108000, 101000, 95000], "color": "#F59E0B" },
    { "name": "Pendidikan", "data": [45000, 52000, 58000, 64000], "color": "#06B6D4" },
    { "name": "Tenaga Kerja", "data": [70000, 75000, 81000, 89000], "color": "#A855F7" },
    { "name": "Kesehatan", "data": [40000, 48000, 55000, 62000], "color": "#EC4899" }
  ],
  "summary": [
    { "name": "Kemiskinan", "direction": "down", "label": "Cenderung Menurun", "status": "positive" },
    { "name": "Pendidikan", "direction": "up", "label": "Cenderung Meningkat", "status": "positive" },
    { "name": "Tenaga Kerja", "direction": "up", "label": "Cenderung Meningkat", "status": "positive" },
    { "name": "Kesehatan", "direction": "up", "label": "Cenderung Meningkat", "status": "positive" }
  ]
}
```

### `GET /api/dashboard/correlation`
- **Response 200 OK**:
```json
{
  "matrix": [
    { "variable": "Pendidikan", "score": -0.68, "label": "Negatif Kuat" },
    { "variable": "Kesehatan", "score": -0.52, "label": "Negatif Sedang" },
    { "variable": "Pengangguran", "score": 0.84, "label": "Positif Kuat" },
    { "variable": "Infrastruktur", "score": -0.45, "label": "Negatif Sedang" }
  ],
  "highest": {
    "variable": "Pengangguran",
    "score": "+0.84",
    "isSignificant": true,
    "description": "Terjadi hubungan positif dan signifikan terhadap tingkat kemiskinan per kecamatan."
  }
}
```

### `GET /api/dashboard/top-insight`
- **Response 200 OK**:
```json
{
  "title": "Top Insight Wilayah Prioritas",
  "text": "Kemiskinan meningkat pada wilayah dengan pengangguran yang relatif tinggi dan capaian pendidikan yang relatif rendah.",
  "severity": "warning"
}
```

### `GET /api/dashboard/recommendations`
- **Response 200 OK**:
```json
[
  {
    "number": 1,
    "icon": "users-round",
    "title": "Perluas peluang ketenagakerjaan",
    "description": "Pelatihan kerja, program padat karya, dan kemitraan industri untuk meningkatkan kesempatan kerja."
  },
  {
    "number": 2,
    "icon": "graduation-cap",
    "title": "Perkuat akses pendidikan",
    "description": "Dukungan bagi siswa rentan dan peningkatan kualitas pembelajaran untuk memperluas akses pendidikan."
  },
  {
    "number": 3,
    "icon": "stethoscope",
    "title": "Tingkatkan layanan kesehatan",
    "description": "Perluasan layanan kesehatan dasar dan pencegahan untuk mengurangi beban pengeluaran masyarakat."
  }
]
```

### `GET /api/dashboard/map?indikator=kemiskinan&tahun=2025`
- **Response 200 OK**:
```json
{
  "tahun": 2025,
  "indikator": "kemiskinan",
  "wilayah": [
    { "id": "dumai-barat", "nama": "Dumai Barat", "penduduk": 52340, "miskin": 7120, "persentase": 13.6, "prioritas": 1, "kategori": "Kritis" },
    { "id": "dumai-timur", "nama": "Dumai Timur", "penduduk": 48210, "miskin": 5480, "persentase": 11.4, "prioritas": 2, "kategori": "Tinggi" },
    { "id": "dumai-kota", "nama": "Dumai Kota", "penduduk": 41350, "miskin": 4110, "persentase": 9.9, "prioritas": 3, "kategori": "Sedang" },
    { "id": "dumai-selatan", "nama": "Dumai Selatan", "penduduk": 36910, "miskin": 3250, "persentase": 8.8, "prioritas": 4, "kategori": "Sedang" },
    { "id": "bukit-kapur", "nama": "Bukit Kapur", "penduduk": 46120, "miskin": 3920, "persentase": 8.5, "prioritas": 5, "kategori": "Rendah" },
    { "id": "sungai-sembilan", "nama": "Sungai Sembilan", "penduduk": 43680, "miskin": 3670, "persentase": 8.4, "prioritas": 6, "kategori": "Rendah" },
    { "id": "medang-kampai", "nama": "Medang Kampai", "penduduk": 28430, "miskin": 2880, "persentase": 7.1, "prioritas": 7, "kategori": "Rendah" }
  ]
}
```

---

## 4. Modul Kategori Data

### `GET /api/categories/`
- **Response 200 OK**: List kategori terintegrasi.
```json
{
  "count": 6,
  "results": [
    { "id": 1, "name": "Kependudukan", "description": "Demografi kependudukan Kota Dumai", "icon": "users", "status": "Aktif", "total_files": 14 },
    { "id": 2, "name": "Ekonomi & Keuangan", "description": "PDRB, inflasi, dan keuangan daerah", "icon": "credit-card", "status": "Aktif", "total_files": 8 },
    { "id": 3, "name": "Kesehatan Sosial", "description": "Fasilitas dan indikator kesehatan publik", "icon": "activity", "status": "Perbaikan", "total_files": 12 },
    { "id": 4, "name": "Pendidikan Daerah", "description": "Angka partisipasi sekolah dan sarana prasarana", "icon": "book-open", "status": "Aktif", "total_files": 9 },
    { "id": 5, "name": "Infrastruktur", "description": "Jalan, jembatan, dan utilitas kota", "icon": "map-pin", "status": "Draft", "total_files": 5 },
    { "id": 6, "name": "Lingkungan Hidup", "description": "Kualitas udara, air, dan kebersihan", "icon": "globe", "status": "Aktif", "total_files": 6 }
  ]
}
```

### `POST /api/categories/`
- **Request Body**: `{ "name": "...", "description": "...", "icon": "...", "status": "Aktif" | "Draft" | "Perbaikan" }`

---

## 5. Modul Pengolahan Dataset

### `POST /api/datasets/upload`
- Multipart form: `file` (CSV / XLSX / XLS, maks 15 MB)

### `GET /api/datasets/`
- Riwayat berkas diunggah & status pemrosesan.

### `GET /api/datasets/{id}/preview`
- Pratinjau 5 baris pertama data tabel.

### `GET /api/datasets/{id}/match-report`
- Ringkasan kolom cocok, baris valid, dan ditolak.

### `POST /api/datasets/{id}/process`
- Memproses dan menyimpan data ke database analitik.

---

## 6. Modul Analisis Data & Data Table

### `GET /api/data/table?tahun=2025&q=&page=1&ordering=-persentase`
- Data tabel agregat per kecamatan untuk tabel utama dan export Excel.

### `GET /api/analysis/options`
- Pilihan kategori, dataset, dan variabel dependent/independent yang tersedia.

### `POST /api/analysis/run`
- Menjalankan komputasi metode analitik terpilih dan mengembalikan metrik serta data bar chart.

---

## 7. Modul Insight, Rekomendasi, Laporan, & Riwayat

### `GET /api/insights/`
- Temuan wilayah konsentrasi, rasio kemajuan, dan tren 2021-2025.

### `GET /api/recommendations/` & `PATCH /api/recommendations/{id}/`
- Rekomendasi kebijakan AI (Total, Tinggi, Sedang, Rendah) dan pembaruan status `diabaikan`, `tersimpan`, `diterapkan`.

### `GET /api/reports/` & `POST /api/reports/`
- Generator dan repositori laporan PDF/Excel/Word dengan ringkasan temuan.

### `GET /api/activity-logs/`
- Audit trail dan riwayat aktivitas pengguna per modul dan waktu.
