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
    get_data_penyakit,
    get_data_pertumbuhan_penduduk,
    get_data_sekolah,
    get_data_disabilitas,
)


from prediction.ml_service import get_prediction_engine

from ml_models.engine import (
    deteksi_outlier,
    rekomendasi_dan_kesimpulan,
    hitung_gap_pendidikan_sd,
    rekomendasi_pendidikan_sd,
)

# KONFIGURASI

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


# HELPER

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

# LIST AND CREATE RECOMMENDATION

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def recommendation_list_create(request):

    if request.method == "GET":

        queryset = Recommendation.objects.exclude(
            sumber_analisis="KMEANS_D_RESIDUAL_K2"
        )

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

# A. GENERATOR SOSIAL

def generate_rekomendasi_sosial():
    """
    Menghasilkan rekomendasi sosial berdasarkan:
    1. Deteksi outlier kelurahan.
    2. Prediksi K-Means seluruh kelurahan.
    3. Profil karakteristik setiap cluster.

    Profil cluster bersifat deskriptif dan bukan penetapan
    tingkat kemiskinan atau prioritas resmi.
    """

    # 1. AMBIL DATA KELURAHAN

    df_kelurahan = get_data_kelurahan()

    if df_kelurahan is None or df_kelurahan.empty:
        raise ValueError("Data kelurahan tidak tersedia.")

    kolom_wajib = [
        "kode_wilayah",
        "nama_sumber",
        "kecamatan_induk",
        "penduduk_jumlah_penduduk",
        "bansos_pbi_jk",
        "bansos_pkh",
        "bansos_sembako",
        "disabilitas_grand_total",
    ]

    kolom_hilang = [
        kolom for kolom in kolom_wajib
        if kolom not in df_kelurahan.columns
    ]

    if kolom_hilang:
        raise ValueError(
            f"Kolom data kelurahan tidak lengkap: {kolom_hilang}"
        )

    # 2. DETEKSI OUTLIER

    hasil_outlier = deteksi_outlier(df_kelurahan)

    if not isinstance(hasil_outlier, dict):
        raise ValueError("Hasil deteksi outlier tidak valid.")

    tinjau = hasil_outlier.get("kelurahan_tinjau")

    if tinjau is None:
        raise ValueError(
            "Hasil deteksi outlier tidak memiliki kelurahan_tinjau."
        )

    if not isinstance(tinjau, pd.DataFrame):
        tinjau = pd.DataFrame(tinjau)

    # 3. PREDIKSI K-MEANS SELURUH KELURAHAN

    engine = get_prediction_engine()

    hasil_cluster = engine.prediksi_kmeans(df_kelurahan)

    if not isinstance(hasil_cluster, pd.DataFrame):
        hasil_cluster = pd.DataFrame(hasil_cluster)

    kolom_cluster = [
        "kode_wilayah",
        "nama_sumber",
        "kecamatan_induk",
        "cluster_d_k2",
    ]

    kolom_cluster_hilang = [
        kolom for kolom in kolom_cluster
        if kolom not in hasil_cluster.columns
    ]

    if kolom_cluster_hilang:
        raise ValueError(
            f"Kolom hasil K-Means tidak lengkap: {kolom_cluster_hilang}"
        )

    if hasil_cluster["kode_wilayah"].duplicated().any():
        raise ValueError(
            "Hasil K-Means memiliki kode wilayah duplikat."
        )

    if len(hasil_cluster) != len(df_kelurahan):
        raise ValueError(
            "Jumlah hasil K-Means tidak sama dengan jumlah data kelurahan."
        )

    # Gabungkan hasil cluster dengan seluruh data kelurahan.
    df_profil = df_kelurahan.merge(
        hasil_cluster[["kode_wilayah", "cluster_d_k2"]],
        on="kode_wilayah",
        how="left",
        validate="one_to_one",
    )

    if df_profil["cluster_d_k2"].isna().any():
        raise ValueError(
            "Ada kelurahan yang belum mendapatkan label cluster."
        )

    # 4. HITUNG PROFIL CLUSTER

    kolom_numerik = [
        "penduduk_jumlah_penduduk",
        "bansos_pbi_jk",
        "bansos_pkh",
        "bansos_sembako",
        "disabilitas_grand_total",
    ]

    for kolom in kolom_numerik:
        df_profil[kolom] = pd.to_numeric(
            df_profil[kolom],
            errors="coerce",
        )

    if df_profil[kolom_numerik].isna().any().any():
        raise ValueError(
            "Terdapat nilai numerik kosong pada data profil cluster."
        )

    if (df_profil["penduduk_jumlah_penduduk"] <= 0).any():
        raise ValueError(
            "Jumlah penduduk harus lebih besar dari nol."
        )

    indikator = {
        "bansos_pbi_jk": "PBI-JK",
        "bansos_pkh": "PKH",
        "bansos_sembako": "Sembako",
        "disabilitas_grand_total": "Disabilitas",
    }

    for kolom in indikator:
        kolom_rasio = f"{kolom}_per_1000"

        df_profil[kolom_rasio] = (
            df_profil[kolom]
            / df_profil["penduduk_jumlah_penduduk"]
        ) * 1000

    kolom_profil = [
        "penduduk_jumlah_penduduk",
        *[
            f"{kolom}_per_1000"
            for kolom in indikator
        ],
    ]

    profil_mean = (
        df_profil
        .groupby("cluster_d_k2")[kolom_profil]
        .mean()
        .round(2)
    )

    profil_median = (
        df_profil
        .groupby("cluster_d_k2")[kolom_profil]
        .median()
        .round(2)
    )

    jumlah_cluster = (
        df_profil["cluster_d_k2"]
        .value_counts()
        .sort_index()
    )

    # 5. SIAPKAN SCREENING V10

    screened = pd.DataFrame(
        columns=[
            "nama_kecamatan",
            "gap_kerusakan_pp",
            "gap_idl_pp",
            "kelurahan_bertanda",
        ]
    )

    # Pastikan DataFrame outlier memiliki struktur yang dibutuhkan.
    if tinjau.empty:
        tinjau = pd.DataFrame(
            columns=[
                "kode_wilayah",
                "nama_sumber",
                "kecamatan_induk",
                "jumlah_kondisi_terdeteksi",
                "indikator_terdeteksi",
            ]
        )

    # 6. JALANKAN ANALISIS V10

    hasil_sosial = rekomendasi_dan_kesimpulan(
        screened=screened,
        klaster=hasil_cluster,
        tinjau=tinjau,
    )

    if not isinstance(hasil_sosial, dict):
        raise ValueError(
            "Hasil analisis sosial V10 tidak valid."
        )

    df_sosial = hasil_sosial.get("rekomendasi")

    if df_sosial is None:
        df_sosial = pd.DataFrame()

    if not isinstance(df_sosial, pd.DataFrame):
        df_sosial = pd.DataFrame(df_sosial)

    # 7. SIAPKAN DAFTAR REKOMENDASI

    daftar = []

    # 7A. REKOMENDASI OUTLIER

    for _, row in df_sosial.iterrows():

        wilayah = str(row["wilayah"])
        sektor = str(row["sektor"])
        dasar_rule = str(row["dasar_rule"])

        # Cari lokasi dari seluruh data kelurahan,
        # bukan hanya dari data outlier.
        data_wilayah = df_profil[
            df_profil["nama_sumber"].astype(str) == wilayah
        ]

        if data_wilayah.empty:
            continue

        data_lokasi = data_wilayah.iloc[0]

        kecamatan = str(data_lokasi["kecamatan_induk"])
        kode_wilayah = str(data_lokasi["kode_wilayah"])

        source_key = f"{dasar_rule}:{kode_wilayah}"

        daftar.append({
            "source_key": source_key,
            "judul": f"Verifikasi data {wilayah} - {sektor}",
            "deskripsi": (
                f"{row['hasil_temuan']}\n\n"
                f"Usulan kegiatan:\n"
                f"{row['rekomendasi_kegiatan']}\n\n"
                "Catatan: hasil merupakan kandidat verifikasi "
                "berdasarkan analisis data, bukan bukti kesalahan "
                "layanan atau penetapan prioritas resmi."
            ),
            "prioritas": "Sedang",
            "kategori": "Sosial",
            "sektor": sektor,
            "lokasi": f"{wilayah}, {kecamatan}",
            "dampak": (
                "Mendukung proses verifikasi dan pemutakhiran "
                "data sosial pada tingkat kelurahan."
            ),
            "target_waktu": "",
            "opd": "",
            "confidence": "",
            "sumber_analisis": "OUTLIER_KELURAHAN",
        })

    # 7B. PROFIL KARAKTERISTIK K-MEANS

    for cluster, jumlah in jumlah_cluster.items():

        if cluster not in profil_mean.index:
            continue

        mean = profil_mean.loc[cluster]
        median = profil_median.loc[cluster]

        rincian = [
            f"Jumlah kelurahan: {int(jumlah)}",
            (
                "Rata-rata jumlah penduduk: "
                f"{mean['penduduk_jumlah_penduduk']:,.2f}"
            ),
        ]

        for kolom, nama_indikator in indikator.items():

            kolom_rasio = f"{kolom}_per_1000"

            rincian.append(
                f"{nama_indikator} per 1.000 penduduk: "
                f"rata-rata {mean[kolom_rasio]:,.2f}, "
                f"median {median[kolom_rasio]:,.2f}"
            )

        deskripsi_profil = (
            f"Profil deskriptif cluster {cluster} berdasarkan "
            f"hasil K-Means pada data kelurahan Kota Dumai.\n\n"
            + "\n".join(
                f"- {item}" for item in rincian
            )
            + "\n\n"
            "Interpretasi: angka tersebut menggambarkan karakteristik "
            "data pada kelompok hasil clustering. Label cluster bukan "
            "tingkat kemiskinan, bukan penilaian kesejahteraan, dan "
            "bukan penetapan prioritas resmi.\n\n"
            "Usulan tindak lanjut: lakukan verifikasi data bersama "
            "instansi terkait sebelum menggunakan profil ini sebagai "
            "dasar perencanaan program."
        )

        daftar.append({
            "source_key": f"V10_KMEANS_PROFILE:{cluster}",
            "judul": f"Profil karakteristik sosial {cluster}",
            "deskripsi": deskripsi_profil,
            "prioritas": "Sedang",
            "kategori": "Sosial",
            "sektor": "Sosial",
            "lokasi": "Kota Dumai",
            "dampak": (
                "Memberikan gambaran deskriptif karakteristik "
                "kelurahan berdasarkan hasil pengelompokan K-Means."
            ),
            "target_waktu": "",
            "opd": "",
            "confidence": "",
            "sumber_analisis": "KMEANS_D_RESIDUAL_K2",
        })

    # 8. KEMBALIKAN HASIL

    return daftar, len(tinjau)

# B. GENERATOR INFRASTRUKTUR PENDIDIKAN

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

        daftar_sekolah = row.get('daftar_sekolah', [])

        if isinstance(daftar_sekolah, str):                                                                                                                                                         
            import json
            daftar_sekolah = json.loads(daftar_sekolah)

        rincian_sekolah = []

        for sekolah in daftar_sekolah:
            total_rusak_sekolah = (
                int(sekolah.get('rusak_ringan', 0))
                + int(sekolah.get('rusak_sedang', 0))
                + int(sekolah.get('rusak_berat', 0))
            )

            if total_rusak_sekolah <= 0:
                continue

            rincian_sekolah.append(
                f"- {sekolah.get('nama_sekolah', 'Nama tidak tersedia')} "
                f"(NPSN: {sekolah.get('npsn', '-')})\n"
                f"  Ruang kelas baik: {sekolah.get('ruang_kelas_baik', 0)}\n"
                f"  Rusak ringan: {sekolah.get('rusak_ringan', 0)}\n"
                f"  Rusak sedang: {sekolah.get('rusak_sedang', 0)}\n"
                f"  Rusak berat: {sekolah.get('rusak_berat', 0)}\n"
                f"  Total ruang rusak: {total_rusak_sekolah}"
            )

        rincian_sekolah_text = (
            '\n\nRincian sekolah yang memiliki ruang kelas rusak:\n'
            + '\n'.join(rincian_sekolah)
            if rincian_sekolah
            else '\n\nTidak ditemukan rincian sekolah yang memiliki ruang kelas rusak.'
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

# C. VALIDASI DATA KESEHATAN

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

# D. GENERATOR KESEHATAN - FASILITAS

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

# E. GENERATOR KESEHATAN - IMUNISASI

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

# F. GENERATOR KEMISKINAN - DATA BANTUAN SOSIAL

def generate_rekomendasi_kemiskinan():
    """
    Pemetaan data penerima program bantuan sosial.

    Data yang digunakan:
    - PBI-JK
    - PKH
    - Bantuan sembako

    Catatan:
    Jumlah penerima program bukan jumlah penduduk miskin.
    Setiap program dihitung terpisah karena penerima antarprogram
    dapat merupakan orang yang sama.
    """

    df = get_data_kelurahan()

    kolom = [
        "kode_wilayah",
        "nama_sumber",
        "bansos_pbi_jk",
        "bansos_pkh",
        "bansos_sembako",
    ]

    if df is None or df.empty:
        raise ValueError("Data bantuan sosial kosong.")

    missing = [c for c in kolom if c not in df.columns]

    if missing:
        raise ValueError(
            f"Kolom bantuan sosial tidak lengkap: {missing}"
        )

    if df["kode_wilayah"].astype(str).duplicated().any():
        raise ValueError("Terdapat kode kelurahan duplikat.")

    if len(df) != 36:
        raise ValueError(
            "Data bantuan sosial harus mencakup 36 kelurahan."
        )

    nama_program = {
        "bansos_pbi_jk": "PBI-JK",
        "bansos_pkh": "PKH",
        "bansos_sembako": "Bantuan sembako",
    }

    total_program = {}
    peringkat_program = {}

    for kolom_data, nama in nama_program.items():

        nilai = [
            nilai_angka(v)
            for v in df[kolom_data]
        ]

        total_program[nama] = sum(nilai)

        sementara = df[
            ["nama_sumber", kolom_data]
        ].copy()

        sementara[kolom_data] = nilai

        sementara = sementara.sort_values(
            kolom_data,
            ascending=False,
        )

        peringkat_program[nama] = [
            f"{row['nama_sumber']}: {nilai_angka(row[kolom_data])}"
            for _, row in sementara.head(5).iterrows()
        ]

    deskripsi = (
        "Pemetaan jumlah penerima program bantuan sosial "
        "berdasarkan data 36 kelurahan di Kota Dumai.\n\n"
        "Jumlah penerima menurut program:\n"
    )

    for nama, total in total_program.items():
        deskripsi += f"- {nama}: {total} catatan penerima.\n"

    deskripsi += "\nLima kelurahan dengan jumlah penerima tertinggi per program:\n"

    for nama, daftar in peringkat_program.items():
        deskripsi += f"\n{nama}:\n"
        deskripsi += "\n".join(
            f"- {item}" for item in daftar
        )

    deskripsi += (
        "\n\nRekomendasi tindak lanjut:\n"
        "Lakukan verifikasi dan pemutakhiran data penerima "
        "bantuan sosial, termasuk pemeriksaan kesesuaian "
        "identitas, status kepesertaan, dan kondisi terkini "
        "penerima pada masing-masing program.\n\n"
        "Catatan: Data penerima PBI-JK, PKH, dan sembako "
        "tidak dapat langsung dianggap sebagai jumlah "
        "penduduk miskin. Satu orang dapat tercatat pada "
        "lebih dari satu program. Data ini juga belum "
        "menunjukkan tingkat kemiskinan suatu kelurahan."
    )

    return [{
        "source_key": "BANSOS_MAPPING:KOTA_DUMAI",

        "judul": (
            "Evaluasi dan Pemutakhiran Data Penerima "
            "Bantuan Sosial Kota Dumai"
        ),

        "deskripsi": deskripsi,

        "prioritas": "Sedang",

        "kategori": "Kemiskinan",

        "sektor": "Bantuan Sosial",

        "lokasi": "Kota Dumai",

        "dampak": (
            "Mendukung pemutakhiran dan verifikasi data "
            "penerima program bantuan sosial."
        ),

        "target_waktu": "Verifikasi data lanjutan",

        "opd": "",

        "confidence": "",

        "sumber_analisis": "BANSOS_36_KELURAHAN",
    }]

# G. GENERATOR KEPENDUDUKAN

def generate_rekomendasi_kependudukan():
    """
    Analisis perubahan jumlah penduduk antarperiode
    Februari 2023 dan Januari 2024 pada 36 kelurahan.

    Tidak menggunakan laju_pertumbuhan_total dari sumber
    sebagai dasar prioritas karena definisi perhitungannya
    belum dikonfirmasi.
    """

    df = get_data_pertumbuhan_penduduk()

    kolom = [
        "kode_wilayah",
        "nama_wilayah",
        "jumlah_202302",
        "jumlah_202401",
        "perubahan_penduduk_persen",
    ]

    if df is None or df.empty:
        raise ValueError("Data pertumbuhan penduduk kosong.")

    missing = [c for c in kolom if c not in df.columns]

    if missing:
        raise ValueError(
            f"Kolom kependudukan tidak lengkap: {missing}"
        )

    if len(df) != 36:
        raise ValueError(
            "Data kependudukan harus mencakup 36 kelurahan."
        )

    if df["kode_wilayah"].astype(str).duplicated().any():
        raise ValueError("Terdapat kode kelurahan duplikat.")

    data_valid = []

    for _, row in df.iterrows():

        awal = nilai_angka(row["jumlah_202302"])
        akhir = nilai_angka(row["jumlah_202401"])

        if awal <= 0:
            raise ValueError(
                f"Jumlah penduduk periode awal tidak valid: "
                f"{row['nama_wilayah']}"
            )

        perubahan = (
            (akhir - awal) / awal
        ) * 100

        data_valid.append({
            "kode_wilayah": str(row["kode_wilayah"]),
            "nama_wilayah": str(row["nama_wilayah"]),
            "awal": awal,
            "akhir": akhir,
            "selisih": akhir - awal,
            "persen": perubahan,
        })

    if not data_valid:
        raise ValueError(
            "Tidak ada data perubahan penduduk yang valid."
        )

    data_valid.sort(
        key=lambda x: x["persen"],
        reverse=True,
    )

    kenaikan = [
        x for x in data_valid
        if x["selisih"] > 0
    ]

    penurunan = [
        x for x in data_valid
        if x["selisih"] < 0
    ]

    rincian = []

    for item in data_valid[:5]:
        rincian.append(
            f"- {item['nama_wilayah']}: "
            f"{item['awal']:,} menjadi {item['akhir']:,}; "
            f"perubahan {item['persen']:.2f}% "
            f"({item['selisih']:+,} jiwa)."
        )

    deskripsi = (
        "Analisis perubahan jumlah penduduk pada "
        "36 kelurahan Kota Dumai.\n\n"
        "Perbandingan periode Februari 2023 "
        "dan Januari 2024.\n\n"
        f"Jumlah kelurahan dengan kenaikan: {len(kenaikan)}.\n"
        f"Jumlah kelurahan dengan penurunan: {len(penurunan)}.\n\n"
        "Lima kelurahan dengan persentase perubahan tertinggi:\n"
        + "\n".join(rincian)
        + "\n\n"
        "Rekomendasi tindak lanjut:\n"
        "Gunakan perubahan jumlah penduduk sebagai bahan "
        "pemutakhiran profil wilayah dan peninjauan kebutuhan "
        "perencanaan pelayanan publik. Lakukan pemeriksaan "
        "administrasi kependudukan pada wilayah dengan "
        "perubahan relatif lebih tinggi.\n\n"
        "Catatan: Persentase merupakan perubahan jumlah "
        "penduduk antara dua periode yang tersedia, bukan "
        "laju pertumbuhan tahunan. Hasil ini tidak "
        "mencampurkan agregat kota, kecamatan, dan kelurahan."
    )

    return [{
        "source_key": "KEPENDUDUKAN_PERUBAHAN:202302_202401",

        "judul": (
            "Analisis Perubahan Jumlah Penduduk "
            "Kota Dumai"
        ),

        "deskripsi": deskripsi,

        "prioritas": "Sedang",

        "kategori": "Kependudukan",

        "sektor": "Administrasi Kependudukan",

        "lokasi": "Kota Dumai",

        "dampak": (
            "Mendukung pemutakhiran profil kependudukan "
            "dan perencanaan pelayanan publik."
        ),

        "target_waktu": "Evaluasi data kependudukan",

        "opd": "Dinas Kependudukan dan Pencatatan Sipil",

        "confidence": "",

        "sumber_analisis": "PERUBAHAN_PENDUDUK_202302_202401",
    }]

# H. GENERATOR PENDIDIKAN

def generate_rekomendasi_pendidikan():
    """
    Pemetaan jumlah sekolah dan peserta didik
    berdasarkan jenjang serta status sekolah.
    """

    df = get_data_sekolah()

    kolom = [
        "npsn",
        "nama_satuan_pendidikan",
        "jenjang_pendidikan",
        "status_sekolah",
        "peserta_didik",
    ]

    if df is None or df.empty:
        raise ValueError("Data sekolah kosong.")

    missing = [c for c in kolom if c not in df.columns]

    if missing:
        raise ValueError(
            f"Kolom data sekolah tidak lengkap: {missing}"
        )

    if df["npsn"].astype(str).duplicated().any():
        raise ValueError("Terdapat NPSN sekolah duplikat.")

    if len(df) != 169:
        raise ValueError(
            "Jumlah sekolah tidak sesuai dengan 169 data terverifikasi."
        )

    df = df.copy()

    df["jenjang_pendidikan"] = (
        df["jenjang_pendidikan"]
        .astype(str)
        .str.strip()
        .str.upper()
    )

    df["status_sekolah"] = (
        df["status_sekolah"]
        .astype(str)
        .str.strip()
    )

    kelompok = df.groupby(
        ["jenjang_pendidikan", "status_sekolah"],
        dropna=False,
    )

    rincian = []
    total_sekolah = 0
    total_peserta = 0
    jumlah_peserta_valid = 0

    for (jenjang, status_sekolah), grup in kelompok:

        jumlah = len(grup)

        peserta = [
            nilai_angka(v)
            for v in grup["peserta_didik"]
        ]

        peserta_total = sum(peserta)

        total_sekolah += jumlah
        total_peserta += peserta_total
        jumlah_peserta_valid += len(peserta)

        rincian.append(
            f"- {jenjang} {status_sekolah}: "
            f"{jumlah} sekolah, "
            f"{peserta_total:,} peserta didik."
        )

    if jumlah_peserta_valid != len(df):
        raise ValueError(
            "Tidak semua data peserta didik berhasil divalidasi."
        )

    deskripsi = (
        "Pemetaan satuan pendidikan berdasarkan "
        "jenjang dan status sekolah di Kota Dumai.\n\n"
        f"Jumlah sekolah terdata: {total_sekolah}.\n"
        f"Jumlah peserta didik terdata: {total_peserta:,}.\n\n"
        "Rincian:\n"
        + "\n".join(rincian)
        + "\n\n"
        "Rekomendasi tindak lanjut:\n"
        "Gunakan hasil pemetaan sebagai bahan pemantauan "
        "distribusi satuan pendidikan dan peserta didik "
        "berdasarkan jenjang serta status sekolah. "
        "Lengkapi analisis dengan data rombongan belajar, "
        "jumlah ruang kelas, kapasitas sekolah, dan "
        "sebaran usia sekolah apabila tersedia.\n\n"
        "Catatan: Jumlah sekolah dan peserta didik tidak "
        "secara langsung menunjukkan mutu pendidikan, "
        "kecukupan kapasitas, maupun pemerataan akses."
    )

    return [{
        "source_key": "PENDIDIKAN_MAPPING:KOTA_DUMAI",

        "judul": (
            "Pemetaan Sekolah dan Peserta Didik "
            "Kota Dumai"
        ),

        "deskripsi": deskripsi,

        "prioritas": "Rendah",

        "kategori": "Pendidikan",

        "sektor": "Pendidikan",

        "lokasi": "Kota Dumai",

        "dampak": (
            "Menyediakan gambaran distribusi sekolah "
            "dan peserta didik berdasarkan jenjang "
            "serta status sekolah."
        ),

        "target_waktu": "Pemantauan data pendidikan",

        "opd": "Dinas Pendidikan dan Kebudayaan",

        "confidence": "",

        "sumber_analisis": "PEMETAAN_SEKOLAH_169",
    }]

# I. GENERATOR KESEHATAN - PENYAKIT

def generate_rekomendasi_penyakit():
    """
    Analisis jumlah kasus penyakit pada tingkat Kota Dumai.

    Tidak membuat kesimpulan prevalensi, risiko, atau
    persebaran penyakit per kecamatan/kelurahan.
    """

    df = get_data_penyakit()

    kolom = [
        "kode_wilayah",
        "nama_wilayah",
        "nama_penyakit",
        "jumlah_laki_laki",
        "jumlah_perempuan",
        "total_kasus",
    ]

    if df is None or df.empty:
        raise ValueError("Data penyakit kosong.")

    missing = [c for c in kolom if c not in df.columns]

    if missing:
        raise ValueError(
            f"Kolom data penyakit tidak lengkap: {missing}"
        )

    if set(df["kode_wilayah"].astype(str)) != {"1472"}:
        raise ValueError(
            "Data penyakit harus merupakan data tingkat Kota Dumai."
        )

    if df["nama_penyakit"].astype(str).duplicated().any():
        raise ValueError(
            "Terdapat kategori penyakit duplikat."
        )

    data = []

    for _, row in df.iterrows():

        laki = nilai_angka(row["jumlah_laki_laki"])
        perempuan = nilai_angka(row["jumlah_perempuan"])
        total = nilai_angka(row["total_kasus"])

        if laki + perempuan != total:
            raise ValueError(
                f"Total kasus tidak sesuai pada kategori "
                f"{row['nama_penyakit']}."
            )

        data.append({
            "nama": str(row["nama_penyakit"]),
            "laki": laki,
            "perempuan": perempuan,
            "total": total,
        })

    data.sort(
        key=lambda x: x["total"],
        reverse=True,
    )

    rincian = []

    for item in data[:5]:
        rincian.append(
            f"- {item['nama']}: {item['total']:,} kasus "
            f"(laki-laki {item['laki']:,}; "
            f"perempuan {item['perempuan']:,})."
        )

    deskripsi = (
        "Analisis jumlah kasus berdasarkan kategori "
        "penyakit pada tingkat Kota Dumai.\n\n"
        f"Jumlah kategori penyakit terdata: {len(data)}.\n\n"
        "Lima kategori dengan jumlah kasus tercatat tertinggi:\n"
        + "\n".join(rincian)
        + "\n\n"
        "Rekomendasi tindak lanjut:\n"
        "Gunakan data sebagai bahan telaah tren pencatatan "
        "kasus dan penentuan kebutuhan analisis kesehatan "
        "lanjutan. Lengkapi data dengan periode pelaporan, "
        "jumlah penduduk, kelompok umur, dan data sasaran "
        "agar analisis epidemiologi dapat dilakukan "
        "secara lebih tepat.\n\n"
        "Catatan: Angka merupakan jumlah kasus yang tercatat "
        "pada tingkat kota. Data ini belum dapat digunakan "
        "untuk menentukan prevalensi, risiko individu, "
        "tren antarperiode, maupun kelurahan dengan kasus "
        "tertinggi. Kategori penyakit juga tidak otomatis "
        "merepresentasikan jumlah individu unik."
    )

    return [{
        "source_key": "PENYAKIT:KOTA_DUMAI",

        "judul": (
            "Analisis Kasus Penyakit "
            "Kota Dumai"
        ),

        "deskripsi": deskripsi,

        "prioritas": "Sedang",

        "kategori": "Kesehatan",

        "sektor": "Penyakit",

        "lokasi": "Kota Dumai",

        "dampak": (
            "Mendukung telaah data kasus penyakit "
            "dan perencanaan analisis kesehatan lanjutan."
        ),

        "target_waktu": "Telaah data kesehatan",

        "opd": "Dinas Kesehatan",

        "confidence": "",

        "sumber_analisis": "PENYAKIT_KOTA_DUMAI",
    }]

# J. GENERATOR SOSIAL - DISABILITAS

def generate_rekomendasi_disabilitas():
    """
    Pemetaan jumlah penyandang disabilitas
    berdasarkan data 36 kelurahan.

    Tidak menghitung prevalensi karena denominator
    jumlah penduduk per kelompok tidak digunakan.
    """

    df = get_data_disabilitas()

    kolom = [
        "kode_wilayah",
        "nama_wilayah",
        "nama_kecamatan",
        "grand_total",
    ]

    if df is None or df.empty:
        raise ValueError("Data disabilitas kosong.")

    missing = [c for c in kolom if c not in df.columns]

    if missing:
        raise ValueError(
            f"Kolom data disabilitas tidak lengkap: {missing}"
        )

    if len(df) != 36:
        raise ValueError(
            "Data disabilitas harus mencakup 36 kelurahan."
        )

    if df["kode_wilayah"].astype(str).duplicated().any():
        raise ValueError(
            "Terdapat kode kelurahan disabilitas duplikat."
        )

    data = []

    for _, row in df.iterrows():

        total = nilai_angka(row["grand_total"])

        data.append({
            "kode": str(row["kode_wilayah"]),
            "kelurahan": str(row["nama_wilayah"]),
            "kecamatan": str(row["nama_kecamatan"]),
            "total": total,
        })

    data.sort(
        key=lambda x: x["total"],
        reverse=True,
    )

    rincian = []

    for item in data[:5]:
        rincian.append(
            f"- {item['kelurahan']}, "
            f"{item['kecamatan']}: "
            f"{item['total']:,} orang tercatat."
        )

    total_kota = sum(
        item["total"] for item in data
    )

    deskripsi = (
        "Pemetaan data penyandang disabilitas "
        "berdasarkan 36 kelurahan Kota Dumai.\n\n"
        f"Jumlah data yang tercatat: {total_kota:,}.\n\n"
        "Lima kelurahan dengan jumlah tercatat tertinggi:\n"
        + "\n".join(rincian)
        + "\n\n"
        "Rekomendasi tindak lanjut:\n"
        "Lakukan pemutakhiran data dan verifikasi kebutuhan "
        "layanan penyandang disabilitas pada masing-masing "
        "kelurahan. Gunakan hasil pemetaan sebagai bahan "
        "koordinasi pelayanan sosial dan penyediaan layanan "
        "yang aksesibel.\n\n"
        "Catatan: Jumlah tercatat bukan angka prevalensi "
        "disabilitas. Perbedaan jumlah antarwilayah belum "
        "dapat diartikan sebagai perbedaan tingkat kejadian "
        "tanpa memperhitungkan jumlah penduduk dan "
        "kelengkapan pencatatan."
    )

    return [{
        "source_key": "DISABILITAS:36_KELURAHAN",

        "judul": (
            "Pemetaan Data Penyandang Disabilitas "
            "Kota Dumai"
        ),

        "deskripsi": deskripsi,

        "prioritas": "Sedang",

        "kategori": "Sosial",

        "sektor": "Disabilitas",

        "lokasi": "Kota Dumai",

        "dampak": (
            "Mendukung pemutakhiran data dan perencanaan "
            "pelayanan sosial yang lebih aksesibel."
        ),

        "target_waktu": "Verifikasi data sosial",

        "opd": "",

        "confidence": "",

        "sumber_analisis": "DISABILITAS_36_KELURAHAN",
    }]

# F. SIMPAN HASIL REKOMENDASI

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

# GENERATE RECOMMENDATIONS

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def recommendation_generate(request):
    """
    Generator rekomendasi multi-sektor.

    Sumber:
    1. Sosial - analisis outlier.
    2. Infrastruktur - kerusakan ruang kelas SD.
    3. Fasilitas kesehatan.
    4. Imunisasi.
    5. Kemiskinan - pemetaan bantuan sosial.
    6. Kependudukan - perubahan jumlah penduduk.
    7. Pendidikan - pemetaan sekolah dan peserta didik.
    8. Kesehatan - data penyakit.
    9. Sosial - data disabilitas.

    Setiap generator berjalan independen.
    Sektor yang gagal tidak membatalkan sektor lainnya.
    """

    daftar_rekomendasi = []

    jumlah_outlier = 0

    jumlah_per_sektor = {
        "sosial": 0,
        "infrastruktur": 0,
        "fasilitas_kesehatan": 0,
        "imunisasi": 0,
        "kemiskinan": 0,
        "kependudukan": 0,
        "pendidikan": 0,
        "penyakit": 0,
        "disabilitas": 0,
    }

    kesalahan = []

    generator = [
        (
            "sosial",
            "Sosial",
            generate_rekomendasi_sosial,
        ),
        (
            "infrastruktur",
            "Infrastruktur Pendidikan",
            generate_rekomendasi_infrastruktur,
        ),
        (
            "fasilitas_kesehatan",
            "Fasilitas Kesehatan",
            generate_rekomendasi_fasilitas_kesehatan,
        ),
        (
            "imunisasi",
            "Imunisasi",
            generate_rekomendasi_imunisasi,
        ),
        (
            "kemiskinan",
            "Kemiskinan",
            generate_rekomendasi_kemiskinan,
        ),
        (
            "kependudukan",
            "Kependudukan",
            generate_rekomendasi_kependudukan,
        ),
        (
            "pendidikan",
            "Pendidikan",
            generate_rekomendasi_pendidikan,
        ),
        (
            "penyakit",
            "Penyakit",
            generate_rekomendasi_penyakit,
        ),
        (
            "disabilitas",
            "Disabilitas",
            generate_rekomendasi_disabilitas,
        ),
    ]

    # A. JALANKAN SEMUA GENERATOR

    for key, nama_sektor, fungsi in generator:

        try:

            hasil = fungsi()

            # Generator sosial lama mengembalikan
            # (daftar_rekomendasi, jumlah_outlier).
            if key == "sosial":

                hasil, jumlah_outlier = hasil

            if hasil is None:
                hasil = []

            daftar_rekomendasi.extend(hasil)

            jumlah_per_sektor[key] = len(hasil)

        except Exception as exc:

            kesalahan.append({
                "sektor": nama_sektor,
                "detail": str(exc),
            })

    # B. SIMPAN DATABASE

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

    # C. RESPONSE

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

            "jumlah_rekomendasi_kemiskinan": (
                jumlah_per_sektor["kemiskinan"]
            ),

            "jumlah_rekomendasi_kependudukan": (
                jumlah_per_sektor["kependudukan"]
            ),

            "jumlah_rekomendasi_pendidikan": (
                jumlah_per_sektor["pendidikan"]
            ),

            "jumlah_rekomendasi_penyakit": (
                jumlah_per_sektor["penyakit"]
            ),

            "jumlah_rekomendasi_disabilitas": (
                jumlah_per_sektor["disabilitas"]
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

    # A. SOSIAL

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

    # B. INFRASTRUKTUR PENDIDIKAN

    try:

        hasil = generate_rekomendasi_infrastruktur()

        daftar_rekomendasi.extend(hasil)

        jumlah_per_sektor["infrastruktur"] = len(hasil)

    except Exception as exc:

        kesalahan.append({
            "sektor": "Infrastruktur Pendidikan",
            "detail": str(exc),
        })

    # C. FASILITAS KESEHATAN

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

    # D. IMUNISASI

    try:

        hasil = generate_rekomendasi_imunisasi()

        daftar_rekomendasi.extend(hasil)

        jumlah_per_sektor["imunisasi"] = len(hasil)

    except Exception as exc:

        kesalahan.append({
            "sektor": "Imunisasi",
            "detail": str(exc),
        })

    # E. SIMPAN DATABASE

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

    # F. RESPONSE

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

# DETAIL, UPDATE, DELETE RECOMMENDATION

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
