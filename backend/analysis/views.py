
import logging
import json

import pandas as pd

from django.core.cache import cache
from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from prediction.data_adapter import (
    get_data_kelurahan,
    get_data_imunisasi,
    get_data_kesiapan,
    get_data_kesiapan_imunisasi,
)

from prediction.ml_service import get_prediction_engine

from ml_models.engine import (
    deskriptif_kelurahan,
    deteksi_outlier,
)


logger = logging.getLogger(__name__)

ANALYSIS_OVERVIEW_CACHE_KEY = "analysis:overview:v1"
ANALYSIS_CACHE_TTL = 60


# ============================================================
# HELPER SERIALISASI
# ============================================================

def dataframe_to_records(data):
    """
    Mengubah DataFrame menjadi list dictionary JSON-safe.
    Nilai NaN akan dikonversi menjadi null.
    """

    if data is None:
        return []

    if isinstance(data, pd.DataFrame):
        return json.loads(
            data.to_json(
                orient="records",
                date_format="iso"
            )
        )

    if isinstance(data, list):
        return data

    return data


def build_cluster_profile(df_kelurahan, hasil_cluster):
    """
    Menghitung distribusi dan profil deskriptif
    K-Means D-Residual K2 untuk halaman Insight.
    Tidak membuat atau menyimpan rekomendasi.
    """

    kolom_numerik = [
        "penduduk_jumlah_penduduk",
        "bansos_pbi_jk",
        "bansos_pkh",
        "bansos_sembako",
        "disabilitas_grand_total",
    ]

    kolom_wajib = [
        "kode_wilayah",
        "cluster_d_k2",
    ]

    for kolom in kolom_wajib:
        if kolom not in hasil_cluster.columns:
            raise ValueError(
                f"Kolom hasil cluster tidak tersedia: {kolom}"
            )

    for kolom in ["kode_wilayah", *kolom_numerik]:
        if kolom not in df_kelurahan.columns:
            raise ValueError(
                f"Kolom data kelurahan tidak tersedia: {kolom}"
            )

    if hasil_cluster["kode_wilayah"].duplicated().any():
        raise ValueError("Kode wilayah cluster duplikat.")

    df = df_kelurahan.merge(
        hasil_cluster[["kode_wilayah", "cluster_d_k2"]],
        on="kode_wilayah",
        how="left",
        validate="one_to_one",
    )

    if df["cluster_d_k2"].isna().any():
        raise ValueError(
            "Ada kelurahan yang belum memiliki cluster."
        )

    for kolom in kolom_numerik:
        df[kolom] = pd.to_numeric(
            df[kolom], errors="coerce"
        )

    if df[kolom_numerik].isna().any().any():
        raise ValueError(
            "Data numerik profil cluster tidak lengkap."
        )

    if (df["penduduk_jumlah_penduduk"] <= 0).any():
        raise ValueError("Jumlah penduduk harus lebih dari nol.")

    indikator = {
        "bansos_pbi_jk": "PBI-JK",
        "bansos_pkh": "PKH",
        "bansos_sembako": "Sembako",
        "disabilitas_grand_total": "Disabilitas",
    }

    # Hitung rasio per 1.000 penduduk.
    for kolom in indikator:
        df[f"{kolom}_per_1000"] = (
            df[kolom] /
            df["penduduk_jumlah_penduduk"]
        ) * 1000

    kolom_profil = [
        "penduduk_jumlah_penduduk",
        *[f"{kolom}_per_1000" for kolom in indikator],
    ]

    grouped = df.groupby("cluster_d_k2", sort=True)

    mean = grouped[kolom_profil].mean().round(2)
    median = grouped[kolom_profil].median().round(2)
    counts = grouped.size()

    jumlah_kelurahan = len(df)
    profil = []

    for cluster in counts.index:
        jumlah = int(counts.loc[cluster])

        rata_rata = {}
        nilai_median = {}

        for kolom in kolom_profil:
            nama = indikator.get(
                kolom.replace("_per_1000", ""),
                "Jumlah penduduk"
            )

            key = (
                "jumlah_penduduk"
                if kolom == "penduduk_jumlah_penduduk"
                else kolom.replace("_per_1000", "")
            )

            satuan = (
                "jiwa"
                if kolom == "penduduk_jumlah_penduduk"
                else "per_1000_penduduk"
            )

            rata_rata[key] = {
                "nilai": float(mean.loc[cluster, kolom]),
                "label": nama,
                "satuan": satuan,
            }

            nilai_median[key] = float(
                median.loc[cluster, kolom]
            )

        profil.append({
            "cluster": str(cluster),
            "jumlah_kelurahan": jumlah,
            "persentase": round(
                jumlah / jumlah_kelurahan * 100, 2
            ),
            "rata_rata": rata_rata,
            "median": nilai_median,
        })

    return {
        "metode": "K-Means D-Residual K2",
        "jumlah_kelurahan": jumlah_kelurahan,
        "jumlah_cluster": len(profil),
        "distribusi": [
            {
                "cluster": item["cluster"],
                "jumlah": item["jumlah_kelurahan"],
                "persentase": item["persentase"],
            }
            for item in profil
        ],
        "profil": profil,
        "keterangan": (
            "Profil cluster merupakan statistik deskriptif "
            "kelompok kelurahan. Label cluster bukan tingkat "
            "kemiskinan atau penetapan prioritas."
        ),
    }



# ============================================================
# ANALYSIS OVERVIEW
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def analysis_overview(request):
    """
    Ringkasan analisis data kelurahan Kota Dumai.

    Fitur:
    - Clustering K-Means
    - Statistik deskriptif
    - Deteksi outlier
    - Data imunisasi kecamatan
    """

    try:
        force_refresh = (
            request.query_params.get("refresh") in ("1", "true")
            or request.query_params.get("force") in ("1", "true")
        )

        if not force_refresh:
            cached_payload = cache.get(ANALYSIS_OVERVIEW_CACHE_KEY)
            if cached_payload is not None:
                return Response(cached_payload)

        # ----------------------------------------------------
        # 1. VALIDASI DATA KELURAHAN (SATU QUERY SAJA)
        # ----------------------------------------------------

        df_kelurahan = get_data_kelurahan()
        readiness = get_data_kesiapan(df=df_kelurahan)

        if not readiness["siap"]:
            return Response({
                "success": False,
                "message": (
                    "Data belum memenuhi persyaratan analisis."
                ),
                "kesiapan_data": readiness,
            }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        # ----------------------------------------------------
        # 2. MEMUAT MODEL ML
        # ----------------------------------------------------

        engine = get_prediction_engine()

        bundle = engine.bundle

        # ----------------------------------------------------
        # 3. PREDIKSI CLUSTER
        # ----------------------------------------------------

        hasil_cluster = engine.prediksi_kmeans(
            df_kelurahan
        )

        if (
            not isinstance(hasil_cluster, pd.DataFrame)
            or "cluster_d_k2" not in hasil_cluster.columns
        ):
            raise ValueError(
                "Output model tidak memiliki kolom cluster_d_k2."
            )

        # ----------------------------------------------------
        # 4. STATISTIK DESKRIPTIF
        # ----------------------------------------------------

        hasil_deskriptif = deskriptif_kelurahan(
            df_kelurahan
        )

        # ----------------------------------------------------
        # 5. DETEKSI OUTLIER
        # ----------------------------------------------------

        hasil_outlier = deteksi_outlier(
            df_kelurahan
        )

        outlier_detail = dataframe_to_records(
            hasil_outlier.get("detail")
        )

        flags_outlier = dataframe_to_records(
            hasil_outlier.get("flags")
        )

        outlier_kelurahan = dataframe_to_records(
            hasil_outlier.get("kelurahan_tinjau")
        )

        # ----------------------------------------------------
        # 6. DISTRIBUSI CLUSTER
        # ----------------------------------------------------

        distribusi = (
            hasil_cluster["cluster_d_k2"]
            .value_counts()
            .sort_index()
            .to_dict()
        )

        distribusi = {
            str(cluster): int(jumlah)
            for cluster, jumlah in distribusi.items()
        }

        # 6A. PROFIL KARAKTERISTIK CLUSTER

        profil_cluster = build_cluster_profile(
            df_kelurahan,
            hasil_cluster,
        )

        # ----------------------------------------------------
        # 7. DATA IMUNISASI (SATU QUERY SAJA)
        # ----------------------------------------------------

        df_imunisasi = get_data_imunisasi()
        readiness_imunisasi = (
            get_data_kesiapan_imunisasi(df=df_imunisasi)
        )

        if readiness_imunisasi["siap"]:
            hasil_imunisasi = dataframe_to_records(
                df_imunisasi
            )
        else:
            hasil_imunisasi = []

        # ----------------------------------------------------
        # 8. STATUS MODEL DAN PERINGATAN
        # ----------------------------------------------------

        status_model = bundle.get("status")

        peringatan_model = [
            (
                "Interpretasi cluster C1 dan C2 perlu mengacu "
                "pada dokumentasi tim ML."
            ),
        ]

        # ----------------------------------------------------
        # 9. RESPONSE API
        # ----------------------------------------------------

        payload = {

            "success": True,

            "versi": "prototype-0.2",

            "model": bundle.get("nama_model"),

            "status_model": status_model,

            "status_analisis": (
                "USULAN_BELUM_DIVALIDASI_INSTANSI"
            ),

            # ------------------------------------------------
            # RINGKASAN
            # ------------------------------------------------

            "ringkasan": {

                "jumlah_kecamatan": (
                    readiness["jumlah_kecamatan"]
                ),

                "jumlah_kelurahan": (
                    readiness["jumlah_kelurahan"]
                ),

                "jumlah_cluster": (
                    bundle.get("jumlah_cluster")
                ),

                "distribusi_cluster": distribusi,

                "jumlah_kelurahan_outlier": (
                    len(outlier_kelurahan)
                ),

                "jumlah_flag_outlier": (
                    len(flags_outlier)
                ),

                "jumlah_detail_outlier": (
                    len(outlier_detail)
                ),

                "jumlah_wilayah_imunisasi": (
                    readiness_imunisasi.get(
                        "jumlah_baris", 0
                    )
                ),

                "jumlah_kecamatan_imunisasi": (
                    readiness_imunisasi.get(
                        "jumlah_kecamatan", 0
                    )
                ),

                "jumlah_kota_imunisasi": (
                    readiness_imunisasi.get(
                        "jumlah_kota", 0
                    )
                ),
            },

            # HASIL CLUSTER 
            "hasil_cluster": dataframe_to_records(
                hasil_cluster
            ),

            # PROFIL KARAKTERISTIK CLUSTER

            "profil_cluster": profil_cluster,

            # ------------------------------------------------
            # STATISTIK DESKRIPTIF
            # ------------------------------------------------

            "statistik_deskriptif": dataframe_to_records(
                hasil_deskriptif
            ),

            # ------------------------------------------------
            # HASIL OUTLIER
            # ------------------------------------------------

            "outlier": {

                "jumlah_detail": len(outlier_detail),

                "jumlah_flags": len(flags_outlier),

                "jumlah_kelurahan_tinjau": (
                    len(outlier_kelurahan)
                ),

                "detail": outlier_detail,

                "flags": flags_outlier,

                "kelurahan_tinjau": outlier_kelurahan,
            },

            # ------------------------------------------------
            # DATA IMUNISASI
            # ------------------------------------------------

            "imunisasi": {

                "siap": readiness_imunisasi["siap"],

                "keterangan": (
                    readiness_imunisasi["pesan"]
                ),

                "persentase_idl_tersedia": False,

                "data": hasil_imunisasi,
            },

            # ------------------------------------------------
            # PERINGATAN
            # ------------------------------------------------

            "peringatan": peringatan_model,

            # ------------------------------------------------
            # CATATAN ANALISIS
            # ------------------------------------------------

            "catatan": [

                "Hasil cluster merupakan analisis pola data.",

                (
                    "Label C1 dan C2 belum diinterpretasikan "
                    "sebagai tingkat prioritas."
                ),

                (
                    "Outlier merupakan indikasi statistik "
                    "yang memerlukan pemeriksaan lebih lanjut."
                ),

                (
                    "Outlier bukan bukti kesalahan data "
                    "atau masalah sosial."
                ),

                (
                    "Hasil analisis belum divalidasi "
                    "oleh instansi terkait."
                ),

                (
                    "Analisis gap pendidikan belum dijalankan "
                    "karena tabel kerusakan sarana pendidikan "
                    "masih kosong."
                ),

                (
                    "Persentase IDL belum dapat dihitung "
                    "karena data sasaran bayi belum tersedia."
                ),

            ],

        }

        cache.set(ANALYSIS_OVERVIEW_CACHE_KEY, payload, ANALYSIS_CACHE_TTL)

        return Response(payload)

    except (ValueError, TypeError, KeyError) as exc:

        logger.exception(
            "Validasi atau pemrosesan analisis SITUAH gagal."
        )

        return Response({

            "success": False,

            "message": str(exc),

        }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

    except Exception:

        logger.exception(
            "Gagal menjalankan analisis SITUAH."
        )

        return Response({

            "success": False,

            "message": (
                "Terjadi kesalahan saat menjalankan analisis."
            ),

        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ============================================================
# ANALYSIS READINESS
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def analysis_readiness(request):
    """
    Memeriksa kesiapan seluruh sumber data analisis SITUAH.
    """

    try:

        # ----------------------------------------------------
        # 1. KESIAPAN DATA KELURAHAN
        # ----------------------------------------------------

        readiness = get_data_kesiapan()

        # ----------------------------------------------------
        # 2. KESIAPAN DATA IMUNISASI
        # ----------------------------------------------------

        readiness_imunisasi = (
            get_data_kesiapan_imunisasi()
        )

        # ----------------------------------------------------
        # 3. RESPONSE
        # ----------------------------------------------------

        return Response({

            "success": True,

            "data": {

                "kelurahan": readiness,

                "imunisasi": readiness_imunisasi,

            },

            "fitur_analisis": {

                "cluster_kelurahan": (
                    readiness["siap"]
                ),

                "statistik_deskriptif": (
                    readiness["siap"]
                ),

                "deteksi_outlier": (
                    readiness["siap"]
                ),

                "data_imunisasi_kecamatan": (
                    readiness_imunisasi["siap"]
                ),

                "gap_pendidikan": False,

                "gap_kesehatan_idl": False,

            },

            "keterangan": [

                (
                    "Analisis clustering, statistik deskriptif, "
                    "dan deteksi outlier menggunakan data "
                    "36 kelurahan."
                ),

                (
                    "Data imunisasi tersedia untuk 7 kecamatan "
                    "dan 1 agregat Kota Dumai."
                ),

                (
                    "Gap pendidikan belum tersedia karena "
                    "tabel kerusakan sarana pendidikan masih kosong."
                ),

                (
                    "Gap kesehatan IDL belum dapat dihitung "
                    "karena data sasaran bayi belum tersedia."
                ),

            ],

        })

    except Exception:

        logger.exception(
            "Gagal memeriksa kesiapan analisis."
        )

        return Response({

            "success": False,

            "message": (
                "Gagal memeriksa kesiapan analisis."
            ),

        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
