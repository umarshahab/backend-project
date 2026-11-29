
import logging
import json

import pandas as pd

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

        # ----------------------------------------------------
        # 1. VALIDASI DATA KELURAHAN
        # ----------------------------------------------------

        readiness = get_data_kesiapan()

        if not readiness["siap"]:
            return Response({
                "success": False,
                "message": (
                    "Data belum memenuhi persyaratan analisis."
                ),
                "kesiapan_data": readiness,
            }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        df_kelurahan = get_data_kelurahan()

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

        # ----------------------------------------------------
        # 7. DATA IMUNISASI
        # ----------------------------------------------------

        readiness_imunisasi = (
            get_data_kesiapan_imunisasi()
        )

        if readiness_imunisasi["siap"]:
            df_imunisasi = get_data_imunisasi()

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
                "Model dibuat menggunakan Scikit-learn 1.6.1, "
                "sedangkan backend menggunakan Scikit-learn 1.9.1. "
                "Kompatibilitas perlu dikonfirmasi kepada tim ML."
            ),
            (
                "Interpretasi cluster C1 dan C2 perlu mengacu "
                "pada dokumentasi tim ML."
            ),
        ]

        # ----------------------------------------------------
        # 9. RESPONSE API
        # ----------------------------------------------------

        return Response({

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

            # ------------------------------------------------
            # HASIL CLUSTER
            # ------------------------------------------------

            "hasil_cluster": dataframe_to_records(
                hasil_cluster
            ),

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

        })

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
