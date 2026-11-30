
import pandas as pd

from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Recommendation
from .serializers import RecommendationSerializer

from prediction.data_adapter import (
    get_data_kelurahan,
    get_data_pendidikan_sd,
    get_data_imunisasi,
    get_data_fasilitas_kesehatan,
)

from prediction.ml_service import get_prediction_engine

from ml_models.engine import (
    deteksi_outlier,
    rekomendasi_dan_kesimpulan,
    hitung_gap_pendidikan_sd,
    rekomendasi_pendidikan_sd,
)


# ============================================================
# KONFIGURASI
# ============================================================

JUMLAH_KECAMATAN = 7

KOLOM_FASILITAS = [
    "rumah_sakit_umum",
    "rumah_sakit_khusus",
    "puskesmas_rawat_inap",
    "puskesmas_non_rawat_inap",
    "klinik_pratama",
    "posyandu",
]

KOLOM_IMUNISASI = [
    "imunisasi_laki_laki",
    "imunisasi_perempuan",
    "total_bayi_terimunisasi",
]


# ============================================================
# HELPER
# ============================================================

def nilai_angka(value):
    """
    Mengubah nilai numerik menjadi integer.

    Nilai kosong dan nilai tidak valid tidak dianggap nol.
    """

    if pd.isna(value):
        raise ValueError("Terdapat nilai numerik kosong.")

    angka = float(value)

    if not angka >= 0:
        raise ValueError("Nilai tidak boleh negatif.")

    if angka == float("inf") or angka == float("-inf"):
        raise ValueError("Nilai numerik tidak valid.")

    if not angka.is_integer():
        raise ValueError("Nilai jumlah harus berupa bilangan bulat.")

    return int(angka)


def validasi_wilayah_kecamatan(df):
    """
    Memastikan data memiliki tepat 7 kecamatan
    dan tidak terdapat kode wilayah duplikat.
    """

    if df is None or df.empty:
        raise ValueError("Data kecamatan tidak tersedia.")

    if "tingkat_wilayah" not in df.columns:
        raise ValueError("Kolom tingkat_wilayah tidak tersedia.")

    if "kode_wilayah" not in df.columns:
        raise ValueError("Kolom kode_wilayah tidak tersedia.")

    kecamatan = df[
        df["tingkat_wilayah"] == "KECAMATAN"
    ].copy()

    if len(kecamatan) != JUMLAH_KECAMATAN:
        raise ValueError(
            "Data harus mencakup tepat 7 kecamatan."
        )

    if kecamatan["kode_wilayah"].astype(str).duplicated().any():
        raise ValueError(
            "Terdapat kode wilayah kecamatan yang duplikat."
        )

    return kecamatan


def get_recommendation_summary(queryset):
    return queryset.aggregate(
        total=Count("id"),
        tinggi=Count("id", filter=Q(prioritas="Tinggi")),
        sedang=Count("id", filter=Q(prioritas="Sedang")),
        rendah=Count("id", filter=Q(prioritas="Rendah")),
        diterapkan=Count("id", filter=Q(status="diterapkan")),
        tersimpan=Count("id", filter=Q(status="tersimpan")),
        diabaikan=Count("id", filter=Q(status="diabaikan")),
        baru=Count("id", filter=Q(status="baru")),
    )


# ============================================================
# LIST AND CREATE RECOMMENDATION
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def recommendation_list_create(request):

    if request.method == "GET":

        queryset = Recommendation.objects.all()

        search = request.query_params.get("q")

        if search:
            queryset = queryset.filter(
                Q(judul__icontains=search)
                | Q(deskripsi__icontains=search)
                | Q(lokasi__icontains=search)
                | Q(sektor__icontains=search)
            )

        prioritas = request.query_params.get("prioritas")

        if prioritas:
            queryset = queryset.filter(
                prioritas__iexact=prioritas
            )

        kategori = request.query_params.get("kategori")

        if kategori:
            queryset = queryset.filter(
                kategori__iexact=kategori
            )

        status_filter = request.query_params.get("status")

        if status_filter:
            queryset = queryset.filter(
                status=status_filter
            )

        summary = get_recommendation_summary(queryset)

        serializer = RecommendationSerializer(
            queryset,
            many=True,
        )

        return Response({
            "results": serializer.data,
            "summary": summary,
        })

    serializer = RecommendationSerializer(
        data=request.data
    )

    if serializer.is_valid():

        recommendation = serializer.save()

        return Response(
            RecommendationSerializer(recommendation).data,
            status=status.HTTP_201_CREATED,
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST,
    )


# ============================================================
# A. GENERATOR SOSIAL
# ============================================================

def generate_rekomendasi_sosial():
    """
    Menghasilkan rekomendasi berdasarkan outlier kelurahan.

    Sumber:
    - bantuan sosial
    - disabilitas
    - data penduduk yang digunakan adapter saat ini

    Hasil outlier merupakan sinyal statistik,
    bukan bukti kesalahan penyaluran bantuan.
    """

    df_kelurahan = get_data_kelurahan()

    if df_kelurahan is None or df_kelurahan.empty:
        raise ValueError("Data kelurahan belum tersedia.")

    hasil_outlier = deteksi_outlier(df_kelurahan)

    if not isinstance(hasil_outlier, dict):
        raise ValueError("Format hasil outlier tidak sesuai.")

    tinjau = hasil_outlier.get("kelurahan_tinjau")

    if tinjau is None:
        raise ValueError("Data kelurahan_tinjau tidak ditemukan.")

    if not isinstance(tinjau, pd.DataFrame):
        tinjau = pd.DataFrame(tinjau)

    if tinjau.empty:
        return [], 0

    engine = get_prediction_engine()

    hasil_cluster = engine.prediksi_kmeans(
        df_kelurahan
    )

    if not isinstance(hasil_cluster, pd.DataFrame):
        hasil_cluster = pd.DataFrame(hasil_cluster)

    screened = pd.DataFrame(
        columns=[
            "nama_kecamatan",
            "gap_kerusakan_pp",
            "gap_idl_pp",
            "kelurahan_bertanda",
        ]
    )

    hasil_sosial = rekomendasi_dan_kesimpulan(
        screened=screened,
        klaster=hasil_cluster,
        tinjau=tinjau,
    )

    df_sosial = hasil_sosial.get("rekomendasi")

    if df_sosial is None or df_sosial.empty:
        return [], len(tinjau)

    daftar = []

    for _, row in df_sosial.iterrows():

        wilayah = str(row["wilayah"])
        sektor = str(row["sektor"])
        dasar_rule = str(row["dasar_rule"])

        data_wilayah = tinjau[
            tinjau["nama_sumber"].astype(str) == wilayah
        ]

        if data_wilayah.empty:
            continue

        data_lokasi = data_wilayah.iloc[0]

        kecamatan = str(
            data_lokasi["kecamatan_induk"]
        )

        kode_wilayah = str(
            data_lokasi["kode_wilayah"]
        )

        source_key = (
            f"{dasar_rule}:{kode_wilayah}"
        )

        daftar.append({

            "source_key": source_key,

            "judul": (
                f"Verifikasi data {wilayah} - {sektor}"
            ),

            "deskripsi": (
                f"Hasil analisis: {row['hasil_temuan']}\n\n"
                f"Rekomendasi tindak lanjut:\n"
                f"{row['rekomendasi_kegiatan']}\n\n"
                "Catatan: Temuan outlier merupakan sinyal "
                "statistik untuk verifikasi data. Temuan ini "
                "bukan bukti kesalahan penyaluran bantuan "
                "atau masalah layanan."
            ),

            "prioritas": "Sedang",
            "kategori": "Sosial",
            "sektor": sektor,

            "lokasi": f"{wilayah}, {kecamatan}",

            "dampak": (
                "Mendukung proses verifikasi dan peningkatan "
                "kualitas data administrasi program terkait."
            ),

            "target_waktu": "",
            "opd": "",
            "confidence": "",

            "sumber_analisis": "OUTLIER_KELURAHAN",
        })

    return daftar, len(tinjau)


# ============================================================
# B. GENERATOR INFRASTRUKTUR PENDIDIKAN
# ============================================================

def generate_rekomendasi_infrastruktur():
    """
    Menghasilkan rekomendasi berdasarkan kerusakan ruang kelas SD.

    Sumber:
    - kerusakan_sarana_pendidikan
    - sekolah
    - wilayah

    Tahun: 2025

    Kategori: Infrastruktur.

    Hanya menghasilkan rekomendasi apabila ada ruang kelas
    yang tercatat rusak.
    """

    df_pendidikan = get_data_pendidikan_sd()

    if df_pendidikan is None or df_pendidikan.empty:
        raise ValueError("Data pendidikan SD belum tersedia.")

    df_gap = hitung_gap_pendidikan_sd(
        df_pendidikan
    )

    hasil = rekomendasi_pendidikan_sd(df_gap)

    if hasil is None or hasil.empty:
        return []

    peta_kode = (
        df_gap.set_index("nama_kecamatan")["kode_wilayah"]
        .to_dict()
    )

    daftar = []

    for _, row in hasil.iterrows():

        wilayah = str(row["wilayah"])

        if wilayah not in peta_kode:
            continue

        kode_wilayah = str(
            peta_kode[wilayah]
        )

        jumlah_rusak = nilai_angka(
            row["jumlah_ruang_rusak"]
        )

        jumlah_rusak_berat = nilai_angka(
            row["jumlah_ruang_rusak_berat"]
        )

        if jumlah_rusak <= 0:
            continue

        peringkat = nilai_angka(
            row["peringkat_kerusakan"]
        )

        if peringkat <= 2:
            prioritas = "Tinggi"

        elif peringkat <= 5:
            prioritas = "Sedang"

        else:
            prioritas = "Rendah"

        persentase = float(
            row["persentase_kerusakan"]
        )

        gap = float(
            row["gap_terhadap_kota_pp"]
        )

        deskripsi = (
            f"Indikator: {row['indikator']}\n\n"

            f"Hasil analisis: {row['hasil_temuan']}\n\n"

            f"Jumlah sekolah terdata: "
            f"{nilai_angka(row['jumlah_sekolah_terdata'])} sekolah.\n"

            f"Persentase kerusakan ruang kelas: "
            f"{persentase:.2f}%.\n"

            f"Gap terhadap agregat Kota Dumai: "
            f"{gap:.2f} poin persentase.\n"

            f"Jumlah ruang kelas rusak: "
            f"{jumlah_rusak} ruang.\n"

            f"Jumlah ruang kelas rusak berat: "
            f"{jumlah_rusak_berat} ruang.\n\n"

            f"Tingkat telaah: {row['tingkat_telaah']}.\n\n"

            f"Rekomendasi tindak lanjut:\n"
            f"{row['rekomendasi_kegiatan']}\n\n"

            f"Status rekomendasi analisis: "
            f"{row['status_rekomendasi']}.\n\n"

            "Sumber data: kerusakan sarana pendidikan "
            "SD tahun 2025.\n\n"

            "Catatan: Analisis hanya mencakup sekolah "
            "yang memiliki data kerusakan. Hasil merupakan "
            "usulan telaah dan belum menjadi penetapan "
            "prioritas rehabilitasi resmi."
        )

        daftar.append({

            # Dipertahankan agar record Pendidikan lama
            # diperbarui, bukan dibuat duplikat.
            "source_key": (
                f"PENDIDIKAN_SD_2025:{kode_wilayah}"
            ),

            "judul": (
                f"Evaluasi Kerusakan Ruang Kelas SD - {wilayah}"
            ),

            "deskripsi": deskripsi,

            "prioritas": prioritas,

            "kategori": "Infrastruktur",

            "sektor": "Infrastruktur Pendidikan",

            "lokasi": f"{wilayah}, Kota Dumai",

            "dampak": (
                "Mendukung identifikasi kebutuhan verifikasi "
                "kondisi ruang kelas dan perencanaan "
                "pemeliharaan atau rehabilitasi sarana "
                "pendidikan."
            ),

            "target_waktu": "Perlu verifikasi lanjutan",

            "opd": "Dinas Pendidikan dan Kebudayaan",

            "confidence": "",

            "sumber_analisis": "INFRASTRUKTUR_SD_2025",
        })

    return daftar


# ============================================================
# C. VALIDASI DATA KESEHATAN
# ============================================================

def validasi_fasilitas_kesehatan(df):
    """
    Validasi data 7 kecamatan dan 1 agregat kota.
    Tidak menganggap nilai NULL sebagai nol.
    """

    kolom_wajib = [
        "kode_wilayah",
        "nama_wilayah",
        "tingkat_wilayah",
        *KOLOM_FASILITAS,
    ]

    if df is None or df.empty:
        raise ValueError("Data fasilitas kesehatan kosong.")

    missing = [
        col for col in kolom_wajib
        if col not in df.columns
    ]

    if missing:
        raise ValueError(
            f"Kolom fasilitas kesehatan tidak lengkap: {missing}"
        )

    kecamatan = validasi_wilayah_kecamatan(df)

    kota = df[
        df["tingkat_wilayah"] == "KOTA"
    ].copy()

    if len(kota) != 1:
        raise ValueError(
            "Data fasilitas harus memiliki satu agregat kota."
        )

    for _, row in df.iterrows():
        for col in KOLOM_FASILITAS:
            nilai_angka(row[col])

    # Pastikan agregat kota sama dengan jumlah kecamatan.
    kota_row = kota.iloc[0]

    for col in KOLOM_FASILITAS:

        total_kecamatan = sum(
            nilai_angka(value)
            for value in kecamatan[col]
        )

        total_kota = nilai_angka(
            kota_row[col]
        )

        if total_kecamatan != total_kota:
            raise ValueError(
                f"Agregat {col} tidak sesuai dengan jumlah kecamatan."
            )

    return kecamatan, kota_row


def validasi_imunisasi(df):
    """
    Validasi data imunisasi 7 kecamatan dan 1 agregat kota.

    Tidak menghitung persentase cakupan.
    """

    kolom_wajib = [
        "kode_wilayah",
        "nama_wilayah",
        "tingkat_wilayah",
        *KOLOM_IMUNISASI,
    ]

    if df is None or df.empty:
        raise ValueError("Data imunisasi kosong.")

    missing = [
        col for col in kolom_wajib
        if col not in df.columns
    ]

    if missing:
        raise ValueError(
            f"Kolom imunisasi tidak lengkap: {missing}"
        )

    kecamatan = validasi_wilayah_kecamatan(df)

    kota = df[
        df["tingkat_wilayah"] == "KOTA"
    ].copy()

    if len(kota) != 1:
        raise ValueError(
            "Data imunisasi harus memiliki satu agregat kota."
        )

    for _, row in df.iterrows():

        laki = nilai_angka(
            row["imunisasi_laki_laki"]
        )

        perempuan = nilai_angka(
            row["imunisasi_perempuan"]
        )

        total = nilai_angka(
            row["total_bayi_terimunisasi"]
        )

        if laki + perempuan != total:
            raise ValueError(
                "Total imunisasi tidak sesuai dengan "
                "penjumlahan laki-laki dan perempuan."
            )

    kota_row = kota.iloc[0]

    for col in KOLOM_IMUNISASI:

        total_kecamatan = sum(
            nilai_angka(value)
            for value in kecamatan[col]
        )

        total_kota = nilai_angka(
            kota_row[col]
        )

        if total_kecamatan != total_kota:
            raise ValueError(
                f"Agregat kota pada {col} tidak sesuai "
                "dengan jumlah kecamatan."
            )

    return kecamatan, kota_row


# ============================================================
# D. GENERATOR KESEHATAN - FASILITAS
# ============================================================

def generate_rekomendasi_fasilitas_kesehatan():
    """
    Menghasilkan rekomendasi pemetaan fasilitas kesehatan.

    Menggunakan agregat tingkat kota dan rincian 7 kecamatan.

    Tidak menyimpulkan kekurangan fasilitas.
    Tidak membuat rasio fasilitas terhadap penduduk.
    """

    df = get_data_fasilitas_kesehatan()

    kecamatan, kota = validasi_fasilitas_kesehatan(df)

    total_kota = {
        col: nilai_angka(kota[col])
        for col in KOLOM_FASILITAS
    }

    nama_fasilitas = {
        "rumah_sakit_umum": "Rumah sakit umum",
        "rumah_sakit_khusus": "Rumah sakit khusus",
        "puskesmas_rawat_inap": "Puskesmas rawat inap",
        "puskesmas_non_rawat_inap": "Puskesmas non-rawat inap",
        "klinik_pratama": "Klinik pratama",
        "posyandu": "Posyandu",
    }

    total_seluruh = sum(
        total_kota.values()
    )

    rincian = []

    for _, row in kecamatan.iterrows():

        bagian = []

        for col in KOLOM_FASILITAS:

            nama = nama_fasilitas[col]

            jumlah = nilai_angka(row[col])

            bagian.append(
                f"{nama}: {jumlah}"
            )

        rincian.append(
            f"{row['nama_wilayah']}: "
            + ", ".join(bagian)
        )

    rincian_text = "\n".join(rincian)

    deskripsi = (
        "Hasil analisis persebaran fasilitas kesehatan "
        "berdasarkan dataset Kota Dumai.\n\n"

        f"Total fasilitas yang tercatat: "
        f"{total_seluruh} unit.\n\n"

        "Rincian tingkat kota:\n"
    )

    for col in KOLOM_FASILITAS:

        deskripsi += (
            f"- {nama_fasilitas[col]}: "
            f"{total_kota[col]} unit.\n"
        )

    deskripsi += (
        "\nRincian per kecamatan:\n"
        f"{rincian_text}\n\n"

        "Rekomendasi tindak lanjut:\n"
        "Lakukan telaah persebaran fasilitas kesehatan "
        "berdasarkan jenis dan kecamatan menggunakan "
        "data yang tersedia. Gunakan hasil pemetaan ini "
        "sebagai bahan evaluasi administrasi dan "
        "perencanaan pemeriksaan data lanjutan.\n\n"

        "Catatan: Jumlah fasilitas tidak secara langsung "
        "menunjukkan kecukupan atau kualitas layanan. "
        "Dataset yang digunakan belum menyediakan "
        "denominator jumlah penduduk maupun standar "
        "kebutuhan fasilitas."
    )

    return [{
        "source_key": "FASILITAS_KESEHATAN:1472",

        "judul": (
            "Evaluasi Persebaran Fasilitas Kesehatan "
            "Kota Dumai"
        ),

        "deskripsi": deskripsi,

        "prioritas": "Rendah",

        "kategori": "Kesehatan",

        "sektor": "Fasilitas Kesehatan",

        "lokasi": "Kota Dumai",

        "dampak": (
            "Menyediakan gambaran persebaran fasilitas "
            "kesehatan berdasarkan jenis dan wilayah "
            "untuk mendukung evaluasi data."
        ),

        "target_waktu": "Telaah data lanjutan",

        "opd": "",

        "confidence": "",

        "sumber_analisis": "FASILITAS_KESEHATAN",
    }]


# ============================================================
# E. GENERATOR KESEHATAN - IMUNISASI
# ============================================================

def generate_rekomendasi_imunisasi():
    """
    Menghasilkan rekomendasi evaluasi persebaran
    jumlah bayi terimunisasi.

    Tidak menghitung persentase cakupan imunisasi
    karena data jumlah sasaran bayi tidak tersedia.
    """

    df = get_data_imunisasi()

    kecamatan, kota = validasi_imunisasi(df)

    total_laki = nilai_angka(
        kota["imunisasi_laki_laki"]
    )

    total_perempuan = nilai_angka(
        kota["imunisasi_perempuan"]
    )

    total_bayi = nilai_angka(
        kota["total_bayi_terimunisasi"]
    )

    rincian = []

    for _, row in kecamatan.iterrows():

        laki = nilai_angka(
            row["imunisasi_laki_laki"]
        )

        perempuan = nilai_angka(
            row["imunisasi_perempuan"]
        )

        total = nilai_angka(
            row["total_bayi_terimunisasi"]
        )

        rincian.append(
            f"{row['nama_wilayah']}: "
            f"laki-laki {laki}, "
            f"perempuan {perempuan}, "
            f"total {total}"
        )

    deskripsi = (
        "Hasil analisis data imunisasi berdasarkan "
        "dataset Kota Dumai.\n\n"

        f"Total bayi terimunisasi: {total_bayi}.\n"
        f"Laki-laki: {total_laki}.\n"
        f"Perempuan: {total_perempuan}.\n\n"

        "Rincian per kecamatan:\n"
        + "\n".join(rincian)
        + "\n\n"

        "Rekomendasi tindak lanjut:\n"
        "Lakukan evaluasi konsistensi pencatatan dan "
        "persebaran jumlah bayi terimunisasi antarwilayah. "
        "Periksa kembali data sasaran bayi agar analisis "
        "cakupan imunisasi dapat dilakukan apabila "
        "variabel sasaran tersedia.\n\n"

        "Catatan: Angka yang ditampilkan merupakan jumlah "
        "bayi terimunisasi, bukan persentase cakupan "
        "imunisasi. Data sasaran seluruh bayi belum "
        "tersedia dalam sumber analisis ini."
    )

    return [{
        "source_key": "IMUNISASI:1472",

        "judul": (
            "Evaluasi Persebaran Data Imunisasi "
            "Kota Dumai"
        ),

        "deskripsi": deskripsi,

        "prioritas": "Rendah",

        "kategori": "Kesehatan",

        "sektor": "Imunisasi",

        "lokasi": "Kota Dumai",

        "dampak": (
            "Mendukung evaluasi konsistensi pencatatan "
            "dan pemetaan jumlah bayi terimunisasi "
            "berdasarkan wilayah."
        ),

        "target_waktu": "Telaah data lanjutan",

        "opd": "",

        "confidence": "",

        "sumber_analisis": "IMUNISASI",
    }]


# ============================================================
# F. SIMPAN HASIL REKOMENDASI
# ============================================================

def simpan_rekomendasi(daftar):
    """
    Menyimpan atau memperbarui rekomendasi.

    source_key mencegah duplikasi.

    Status dan tanggal diterapkan tidak dimasukkan
    ke defaults sehingga perubahan pengguna dipertahankan.
    """

    jumlah_dibuat = 0
    jumlah_diperbarui = 0

    for item in daftar:

        data = item.copy()

        source_key = data.pop("source_key")

        _, created = Recommendation.objects.update_or_create(
            source_key=source_key,
            defaults=data,
        )

        if created:
            jumlah_dibuat += 1

        else:
            jumlah_diperbarui += 1

    return {
        "dibuat": jumlah_dibuat,
        "diperbarui": jumlah_diperbarui,
    }


# ============================================================
# GENERATE RECOMMENDATIONS
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def recommendation_generate(request):

    """
    Generator rekomendasi multi-sektor.

    Sektor:
    1. Sosial.
    2. Infrastruktur Pendidikan.
    3. Fasilitas Kesehatan.
    4. Imunisasi.

    Setiap sektor diproses secara independen.

    Hanya hasil dari sumber data yang berhasil divalidasi
    yang akan disimpan.
    """

    daftar_rekomendasi = []

    jumlah_outlier = 0

    jumlah_per_sektor = {
        "sosial": 0,
        "infrastruktur": 0,
        "fasilitas_kesehatan": 0,
        "imunisasi": 0,
    }

    kesalahan = []

    # --------------------------------------------------------
    # A. SOSIAL
    # --------------------------------------------------------

    try:

        hasil, jumlah_outlier = (
            generate_rekomendasi_sosial()
        )

        daftar_rekomendasi.extend(hasil)

        jumlah_per_sektor["sosial"] = len(hasil)

    except Exception as exc:

        kesalahan.append({
            "sektor": "Sosial",
            "detail": str(exc),
        })

    # --------------------------------------------------------
    # B. INFRASTRUKTUR PENDIDIKAN
    # --------------------------------------------------------

    try:

        hasil = generate_rekomendasi_infrastruktur()

        daftar_rekomendasi.extend(hasil)

        jumlah_per_sektor["infrastruktur"] = len(hasil)

    except Exception as exc:

        kesalahan.append({
            "sektor": "Infrastruktur Pendidikan",
            "detail": str(exc),
        })

    # --------------------------------------------------------
    # C. FASILITAS KESEHATAN
    # --------------------------------------------------------

    try:

        hasil = (
            generate_rekomendasi_fasilitas_kesehatan()
        )

        daftar_rekomendasi.extend(hasil)

        jumlah_per_sektor["fasilitas_kesehatan"] = len(hasil)

    except Exception as exc:

        kesalahan.append({
            "sektor": "Fasilitas Kesehatan",
            "detail": str(exc),
        })

    # --------------------------------------------------------
    # D. IMUNISASI
    # --------------------------------------------------------

    try:

        hasil = generate_rekomendasi_imunisasi()

        daftar_rekomendasi.extend(hasil)

        jumlah_per_sektor["imunisasi"] = len(hasil)

    except Exception as exc:

        kesalahan.append({
            "sektor": "Imunisasi",
            "detail": str(exc),
        })

    # --------------------------------------------------------
    # E. SIMPAN DATABASE
    # --------------------------------------------------------

    jumlah_dibuat = 0
    jumlah_diperbarui = 0

    try:

        with transaction.atomic():

            hasil_simpan = simpan_rekomendasi(
                daftar_rekomendasi
            )

            jumlah_dibuat = hasil_simpan["dibuat"]

            jumlah_diperbarui = hasil_simpan["diperbarui"]

    except Exception as exc:

        return Response(
            {
                "success": False,
                "detail": (
                    "Gagal menyimpan rekomendasi ke database."
                ),
                "error": str(exc),
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # --------------------------------------------------------
    # F. RESPONSE
    # --------------------------------------------------------

    berhasil = len(kesalahan) == 0

    return Response(
        {
            "success": berhasil,

            "message": (
                "Seluruh sektor berhasil diproses."
                if berhasil
                else "Generator selesai dengan beberapa sektor gagal."
            ),

            "jumlah_temuan_outlier": jumlah_outlier,

            "jumlah_rekomendasi": len(
                daftar_rekomendasi
            ),

            "jumlah_rekomendasi_sosial": (
                jumlah_per_sektor["sosial"]
            ),

            "jumlah_rekomendasi_infrastruktur": (
                jumlah_per_sektor["infrastruktur"]
            ),

            "jumlah_rekomendasi_fasilitas_kesehatan": (
                jumlah_per_sektor["fasilitas_kesehatan"]
            ),

            "jumlah_rekomendasi_imunisasi": (
                jumlah_per_sektor["imunisasi"]
            ),

            "dibuat": jumlah_dibuat,

            "diperbarui": jumlah_diperbarui,

            "kesalahan": kesalahan,
        },
        status=(
            status.HTTP_200_OK
            if berhasil
            else status.HTTP_207_MULTI_STATUS
        ),
    )


# ============================================================
# DETAIL, UPDATE, DELETE RECOMMENDATION
# ============================================================

@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def recommendation_detail(request, pk):

    try:

        recommendation = Recommendation.objects.get(
            pk=pk
        )

    except Recommendation.DoesNotExist:

        return Response(
            {
                "detail": "Rekomendasi tidak ditemukan."
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    # GET
    if request.method == "GET":

        serializer = RecommendationSerializer(
            recommendation
        )

        return Response(
            serializer.data
        )

    # PATCH
    if request.method == "PATCH":

        serializer = RecommendationSerializer(
            recommendation,
            data=request.data,
            partial=True,
        )

        if serializer.is_valid():

            updated = serializer.save()

            if updated.status == "diterapkan":

                if not updated.tanggal_diterapkan:

                    updated.tanggal_diterapkan = (
                        timezone.localdate()
                    )

                    updated.save(
                        update_fields=[
                            "tanggal_diterapkan"
                        ]
                    )

            elif updated.tanggal_diterapkan:

                updated.tanggal_diterapkan = None

                updated.save(
                    update_fields=[
                        "tanggal_diterapkan"
                    ]
                )

            return Response(
                RecommendationSerializer(updated).data
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    # DELETE
    recommendation.delete()

    return Response(
        {
            "detail": "Rekomendasi berhasil dihapus."
        },
        status=status.HTTP_200_OK,
    )
