
import logging
import json

import numpy as np
import pandas as pd
from scipy import stats
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler

from django.core.cache import cache
from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from dashboard.views import get_regional_data
from prediction.data_adapter import (
    get_data_kelurahan,
    get_data_imunisasi,
    get_data_kesiapan,
    get_data_kesiapan_imunisasi,
    get_data_pertumbuhan_penduduk,
    get_data_tenaga_kerja,
)

from prediction.ml_service import get_prediction_engine

from ml_models.engine import (
    deskriptif_kelurahan,
    deteksi_outlier,
)


logger = logging.getLogger(__name__)

ANALYSIS_OVERVIEW_CACHE_KEY = "analysis:overview:v2"
ANALYSIS_CACHE_TTL = 60


def _kekuatan_korelasi(nilai):
    abs_v = abs(float(nilai))
    if abs_v >= 0.7:
        return "Kuat"
    if abs_v >= 0.4:
        return "Sedang"
    return "Lemah"


def build_lima_pertanyaan(df_kelurahan, hasil_cluster, profil_cluster, outlier_kelurahan):
    """
    Menyusun 5 Pertanyaan Detail analitik:
    - P1: Korelasi Spearman/Pearson (Perhitungan)
    - P2: Identifikasi Indikator Penting - Random Forest & MLR (Bersyarat)
    - P3: Pengelompokan Wilayah - K-Means Clustering (AI)
    - P4: Penentuan Prioritas Wilayah - Weighted Sum Model / WSM (Perhitungan)
    - P5: Deteksi Permasalahan - Outlier IQR & MAD (Perhitungan)
    """

    df = df_kelurahan.copy()
    for col in [
        "penduduk_jumlah_penduduk",
        "bansos_pbi_jk",
        "bansos_pkh",
        "bansos_sembako",
        "disabilitas_grand_total",
    ]:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0)

    pop = df["penduduk_jumlah_penduduk"].replace(0, np.nan)
    df["total_bansos_per_1000"] = (
        (df["bansos_pbi_jk"] + df["bansos_pkh"] + df["bansos_sembako"]) / pop * 1000
    ).fillna(0.0)
    df["pbi_jk_per_1000"] = (df["bansos_pbi_jk"] / pop * 1000).fillna(0.0)
    df["pkh_per_1000"] = (df["bansos_pkh"] / pop * 1000).fillna(0.0)
    df["sembako_per_1000"] = (df["bansos_sembako"] / pop * 1000).fillna(0.0)
    df["disabilitas_per_1000"] = (df["disabilitas_grand_total"] / pop * 1000).fillna(0.0)

    # Gabungkan tenaga kerja & pertumbuhan penduduk tingkat kelurahan secara aman.
    try:
        df_kerja = get_data_tenaga_kerja()
        if df_kerja is not None and not df_kerja.empty:
            kel_kerja = df_kerja[df_kerja["tingkat_wilayah"] == "KELURAHAN"].copy()
            kel_kerja["total_penduduk_kerja"] = pd.to_numeric(
                kel_kerja["total_penduduk_kerja"], errors="coerce"
            ).fillna(0.0)
            kel_kerja["belum_bekerja"] = pd.to_numeric(
                kel_kerja["belum_bekerja"], errors="coerce"
            ).fillna(0.0)
            kel_kerja["persen_belum_bekerja"] = np.where(
                kel_kerja["total_penduduk_kerja"] > 0,
                kel_kerja["belum_bekerja"] / kel_kerja["total_penduduk_kerja"] * 100,
                0.0,
            )
            df = df.merge(
                kel_kerja[["kode_wilayah", "persen_belum_bekerja"]],
                on="kode_wilayah",
                how="left",
            )
    except Exception:
        logger.warning("Data tenaga kerja gagal digabung ke analisis P1/P2.", exc_info=True)

    if "persen_belum_bekerja" not in df.columns:
        df["persen_belum_bekerja"] = 0.0
    df["persen_belum_bekerja"] = df["persen_belum_bekerja"].fillna(0.0)

    try:
        df_pert = get_data_pertumbuhan_penduduk()
        if df_pert is not None and not df_pert.empty and "perubahan_penduduk_persen" in df_pert.columns:
            df_pert_sub = df_pert[["kode_wilayah", "perubahan_penduduk_persen"]].copy()
            df_pert_sub["perubahan_penduduk_persen"] = pd.to_numeric(
                df_pert_sub["perubahan_penduduk_persen"], errors="coerce"
            ).fillna(0.0)
            df = df.merge(df_pert_sub, on="kode_wilayah", how="left")
    except Exception:
        logger.warning("Data pertumbuhan penduduk gagal digabung ke analisis P1/P2.", exc_info=True)

    if "perubahan_penduduk_persen" not in df.columns:
        df["perubahan_penduduk_persen"] = 0.0
    df["perubahan_penduduk_persen"] = df["perubahan_penduduk_persen"].fillna(0.0)

    # P1: Korelasi Spearman/Pearson terhadap rasio pencatatan BANSOS (36 kelurahan)
    target_y = df["total_bansos_per_1000"].to_numpy(dtype=float)
    kandidat_x = [
        ("disabilitas_per_1000", "Disabilitas per 1.000 Penduduk"),
        ("persen_belum_bekerja", "Tenaga Kerja: Belum/Tidak Bekerja (%)"),
        ("penduduk_jumlah_penduduk", "Jumlah Penduduk"),
        ("perubahan_penduduk_persen", "Pertumbuhan Penduduk (%)"),
    ]
    korelasi_hasil = []
    for col, label in kandidat_x:
        x_vals = df[col].to_numpy(dtype=float)
        if len(x_vals) >= 4 and np.std(x_vals) > 0 and np.std(target_y) > 0:
            r_val, p_pearson = stats.pearsonr(x_vals, target_y)
            rho_val, p_spearman = stats.spearmanr(x_vals, target_y)
        else:
            r_val, p_pearson, rho_val, p_spearman = 0.0, 1.0, 0.0, 1.0
        korelasi_hasil.append({
            "indikator": label,
            "kolom": col,
            "pearson_r": round(float(r_val), 3),
            "pearson_p": round(float(p_pearson), 4),
            "spearman_rho": round(float(rho_val), 3),
            "spearman_p": round(float(p_spearman), 4),
            "arah": "Positif" if rho_val >= 0 else "Negatif",
            "kekuatan": _kekuatan_korelasi(rho_val),
        })
    korelasi_hasil.sort(key=lambda item: abs(item["spearman_rho"]), reverse=True)

    # P2: Random Forest & MLR Bersyarat (target: total_bansos_per_1000 sebagai proksi pencatatan bansos)
    fitur_p2 = [
        ("disabilitas_per_1000", "Disabilitas per 1.000 Penduduk"),
        ("persen_belum_bekerja", "Belum/Tidak Bekerja (%)"),
        ("penduduk_jumlah_penduduk", "Jumlah Penduduk"),
        ("perubahan_penduduk_persen", "Pertumbuhan Penduduk (%)"),
    ]
    X_raw = df[[c for c, _ in fitur_p2]].to_numpy(dtype=float)
    rf_importances = []
    mlr_r2 = 0.0
    if len(df) >= 10 and np.std(target_y) > 0:
        rf = RandomForestRegressor(n_estimators=100, random_state=42, max_depth=4)
        rf.fit(X_raw, target_y)

        X_scaled = StandardScaler().fit_transform(X_raw)
        mlr = LinearRegression().fit(X_scaled, target_y)
        mlr_r2 = float(mlr.score(X_scaled, target_y))

        for idx, (col, label) in enumerate(fitur_p2):
            rf_importances.append({
                "indikator": label,
                "kolom": col,
                "importance_persen": round(float(rf.feature_importances_[idx]) * 100, 2),
                "koefisien_mlr_standar": round(float(mlr.coef_[idx]), 3),
            })
        rf_importances.sort(key=lambda item: item["importance_persen"], reverse=True)

    # P3: K-Means Clustering (satu-satunya model AI)
    distribusi_c = hasil_cluster["cluster_d_k2"].value_counts().to_dict()
    c1_count = int(distribusi_c.get("C1", 0))
    c2_count = int(distribusi_c.get("C2", 0))

    # P4: Weighted Sum Model (WSM) pada 7 kecamatan
    try:
        regional = get_regional_data()
    except Exception:
        regional = []
    wsm_ranking = sorted(
        [
            {
                "peringkat": r.get("prioritas", 0),
                "nama_kecamatan": r["nama"],
                "skor_wsm": r.get("skor_wsm", 0),
                "rasio_bansos": r["rasio_penerima_bansos"],
                "belum_bekerja_persen": r["persen_belum_bekerja"],
                "kerusakan_sd_smp_persen": r["persen_rusak_sd_smp"],
                "kategori": r.get("kategori", "Sedang"),
            }
            for r in regional
        ],
        key=lambda item: item["peringkat"],
    )

    return [
        {
            "id": "P1",
            "judul": "1. Analisis Hubungan Indikator",
            "jenis": "Analisis Perhitungan",
            "metode": "Korelasi Spearman & Pearson",
            "pertanyaan": (
                "Bagaimana hubungan statistik antara indikator lintas sektor (kependudukan, "
                "tenaga kerja, pendidikan SD–SMP, kesehatan, dan disabilitas) dengan pencatatan "
                "penerima bantuan sosial PBI-JK, PKH, serta Sembako antarwilayah di Kota Dumai?"
            ),
            "ringkasan": (
                f"Hubungan terkuat pada pencatatan BANSOS per 1.000 penduduk ditunjukkan oleh "
                f"{korelasi_hasil[0]['indikator']} (Spearman ρ = {korelasi_hasil[0]['spearman_rho']}, "
                f"Pearson r = {korelasi_hasil[0]['pearson_r']}, kekuatan {korelasi_hasil[0]['kekuatan']})."
                if korelasi_hasil else "Data korelasi belum mencukupi."
            ),
            "catatan": "Korelasi mengukur asosiasi statistik pencatatan BANSOS lintas wilayah, bukan sebab-akibat maupun tingkat kemiskinan absolut.",
            "tabel": korelasi_hasil,
        },
        {
            "id": "P2",
            "judul": "2. Identifikasi Indikator Penting",
            "jenis": "Perhitungan Bersyarat",
            "metode": "Random Forest & Regresi Linear Berganda (MLR) — Bersyarat",
            "pertanyaan": (
                "Indikator lintas sektor apa yang menunjukkan kontribusi paling konsisten terhadap "
                "variasi pencatatan bantuan sosial antarwilayah di Kota Dumai?"
            ),
            "ringkasan": (
                f"Pada uji bersyarat terhadap indeks pencatatan BANSOS (R² MLR = {mlr_r2:.2f}), "
                f"fitur paling informatif adalah {rf_importances[0]['indikator']} "
                f"(importance {rf_importances[0]['importance_persen']}%)."
                if rf_importances else "Model bersyarat belum dapat dijalankan."
            ),
            "catatan": (
                "BERSYARAT: Random Forest dan MLR membutuhkan target numerik independen yang jelas serta observasi memadai. "
                "Hasil tidak membuktikan hubungan sebab-akibat dan tidak menggantikan pengukuran kemiskinan resmi."
            ),
            "r2_mlr": round(mlr_r2, 3),
            "tabel": rf_importances,
        },
        {
            "id": "P3",
            "judul": "3. Pengelompokan Karakteristik Wilayah",
            "jenis": "Model AI (Machine Learning)",
            "metode": "K-Means D-Residual K2",
            "pertanyaan": (
                "Bagaimana kelurahan di Kota Dumai dikelompokkan berdasarkan kemiripan pola "
                "BANSOS dan disabilitas terhadap prediksi jumlah penduduk?"
            ),
            "ringkasan": (
                f"Satu-satunya model AI (K-Means D-Residual K2) membagi 36 kelurahan menjadi "
                f"C1 ({c1_count} kelurahan: BANSOS & disabilitas tercatat cenderung lebih tinggi dibanding prediksi jumlah penduduk) "
                f"dan C2 ({c2_count} kelurahan: cenderung lebih rendah dibanding prediksi jumlah penduduk)."
            ),
            "catatan": "Label C1 dan C2 adalah pengelompokan pola residual administratif, bukan label miskin/tidak miskin atau penetapan prioritas resmi.",
            "tabel": profil_cluster.get("profil", []),
        },
        {
            "id": "P4",
            "judul": "4. Penentuan Prioritas Wilayah",
            "jenis": "Analisis Perhitungan",
            "metode": "Weighted Sum Model (WSM)",
            "pertanyaan": (
                "Wilayah kecamatan mana yang perlu diprioritaskan berdasarkan bobot indikator "
                "BANSOS (30%), tenaga kerja belum bekerja (25%), kerusakan SD–SMP (25%), dan disabilitas (20%)?"
            ),
            "ringkasan": (
                f"Berdasarkan perhitungan WSM, peringkat #1 ditempati Kecamatan {wsm_ranking[0]['nama_kecamatan']} "
                f"(skor {wsm_ranking[0]['skor_wsm']}), diikuti {wsm_ranking[1]['nama_kecamatan']} "
                f"(skor {wsm_ranking[1]['skor_wsm']})."
                if len(wsm_ranking) >= 2 else "Peringkat WSM belum tersedia."
            ),
            "catatan": "Skor WSM bersifat kalkulasi terbobot lintas indikator untuk membantu telaah prioritas perangkat daerah.",
            "tabel": wsm_ranking,
        },
        {
            "id": "P5",
            "judul": "5. Deteksi Permasalahan / Pencilan Data",
            "jenis": "Analisis Perhitungan",
            "metode": "Deteksi Outlier (IQR 1,5 & MAD 3,5)",
            "pertanyaan": (
                "Kelurahan dan indikator mana yang menunjukkan nilai menyimpang dibandingkan "
                "wilayah lain sehingga perlu ditinjau lebih lanjut?"
            ),
            "ringkasan": (
                f"Terdeteksi {len(outlier_kelurahan)} kelurahan dengan nilai ekstrem pada indikator BANSOS atau disabilitas "
                f"(skala jumlah maupun rasio per 1.000 penduduk)."
            ),
            "catatan": "Nilai ekstrem belum tentu merupakan masalah; hasil perlu diperiksa berdasarkan konteks lapangan dan validitas pencatatan data.",
            "tabel": outlier_kelurahan,
        },
    ]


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

        # 6B. 5 PERTANYAAN DETAIL (P1–P5)

        lima_pertanyaan = build_lima_pertanyaan(
            df_kelurahan,
            hasil_cluster,
            profil_cluster,
            outlier_kelurahan,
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

            # 5 PERTANYAAN DETAIL (P1–P5)

            "lima_pertanyaan": lima_pertanyaan,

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
