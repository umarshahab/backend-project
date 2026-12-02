from django.core.cache import cache
from django.http import JsonResponse
from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from math import sqrt

REGIONAL_DATA_CACHE_KEY = "dashboard:regional_data:v1"
REGIONAL_DATA_CACHE_TTL = 60


def fetch_all(sql, params=None):
    """Menjalankan query dan mengembalikan hasil dalam bentuk dictionary."""
    with connection.cursor() as cursor:
        cursor.execute(sql, params or [])
        columns = [column[0] for column in cursor.description]
        return [
            dict(zip(columns, row))
            for row in cursor.fetchall()
        ]


def number(value):
    return float(value or 0)


def get_regional_data():
    """
    Mengambil data berdasarkan kecamatan dalam satu query teragregasi
    agar JOIN tidak menyebabkan data terhitung berulang dan meminimalkan
    round-trip database.
    """

    cached = cache.get(REGIONAL_DATA_CACHE_KEY)
    if cached is not None:
        return cached

    rows = fetch_all("""
        WITH pop AS (
            SELECT
                kode_wilayah,
                COALESCE(SUM(jumlah), 0) AS penduduk,
                COALESCE(SUM(laki_laki), 0) AS laki_laki,
                COALESCE(SUM(perempuan), 0) AS perempuan
            FROM penduduk_jenis_kelamin
            GROUP BY kode_wilayah
        ),
        bansos AS (
            SELECT
                kode_wilayah,
                COALESCE(SUM(jumlah_pbi_jk), 0) AS pbi_jk,
                COALESCE(SUM(jumlah_bansos_pkh), 0) AS pkh,
                COALESCE(SUM(jumlah_bansos_sembako), 0) AS sembako
            FROM bantuan_sosial
            GROUP BY kode_wilayah
        ),
        health AS (
            SELECT
                kode_wilayah,
                COALESCE(SUM(rumah_sakit_umum), 0) AS rumah_sakit_umum,
                COALESCE(SUM(rumah_sakit_khusus), 0) AS rumah_sakit_khusus,
                COALESCE(SUM(puskesmas_rawat_inap), 0) AS puskesmas_rawat_inap,
                COALESCE(SUM(puskesmas_non_rawat_inap), 0) AS puskesmas_non_rawat_inap,
                COALESCE(SUM(klinik_pratama), 0) AS klinik_pratama,
                COALESCE(SUM(posyandu), 0) AS posyandu
            FROM fasilitas_kesehatan
            GROUP BY kode_wilayah
        ),
        school AS (
            SELECT
                kode_wilayah,
                COUNT(*) AS jumlah_sekolah,
                COALESCE(SUM(peserta_didik), 0) AS peserta_didik
            FROM sekolah
            GROUP BY kode_wilayah
        )
        SELECT
            w.kode_wilayah,
            w.nama_wilayah,
            COALESCE(pop.penduduk, 0) AS penduduk,
            COALESCE(pop.laki_laki, 0) AS laki_laki,
            COALESCE(pop.perempuan, 0) AS perempuan,
            COALESCE(bansos.pbi_jk, 0) AS pbi_jk,
            COALESCE(bansos.pkh, 0) AS pkh,
            COALESCE(bansos.sembako, 0) AS sembako,
            COALESCE(health.rumah_sakit_umum, 0) AS rumah_sakit_umum,
            COALESCE(health.rumah_sakit_khusus, 0) AS rumah_sakit_khusus,
            COALESCE(health.puskesmas_rawat_inap, 0) AS puskesmas_rawat_inap,
            COALESCE(health.puskesmas_non_rawat_inap, 0) AS puskesmas_non_rawat_inap,
            COALESCE(health.klinik_pratama, 0) AS klinik_pratama,
            COALESCE(health.posyandu, 0) AS posyandu,
            COALESCE(school.jumlah_sekolah, 0) AS jumlah_sekolah,
            COALESCE(school.peserta_didik, 0) AS peserta_didik
        FROM wilayah w
        LEFT JOIN pop ON pop.kode_wilayah = w.kode_wilayah
        LEFT JOIN bansos ON bansos.kode_wilayah = w.kode_wilayah
        LEFT JOIN health ON health.kode_wilayah = w.kode_wilayah
        LEFT JOIN school ON school.kode_wilayah = w.kode_wilayah
        WHERE w.tingkat_wilayah = 'KECAMATAN'
        ORDER BY w.nama_wilayah
    """)

    result = []

    for item in rows:
        penduduk = number(item.get("penduduk"))
        pbi = number(item.get("pbi_jk"))
        pkh = number(item.get("pkh"))
        sembako = number(item.get("sembako"))

        # Akumulasi penerima program, bukan individu unik.
        total_bansos = pbi + pkh + sembako

        rasio = (
            (total_bansos / penduduk) * 100
            if penduduk > 0 else 0
        )

        total_fasilitas = sum([
            number(item.get("rumah_sakit_umum")),
            number(item.get("rumah_sakit_khusus")),
            number(item.get("puskesmas_rawat_inap")),
            number(item.get("puskesmas_non_rawat_inap")),
            number(item.get("klinik_pratama")),
            number(item.get("posyandu")),
        ])

        result.append({
            "kode_wilayah": item["kode_wilayah"],
            "id": item["nama_wilayah"].lower().replace(" ", "-"),
            "nama": item["nama_wilayah"],
            "penduduk": penduduk,
            "laki_laki": number(item.get("laki_laki")),
            "perempuan": number(item.get("perempuan")),
            "pbi_jk": pbi,
            "pkh": pkh,
            "sembako": sembako,
            "total_bansos": total_bansos,
            "miskin": total_bansos,
            "persentase": round(rasio, 2),
            "rasio_penerima_bansos": round(rasio, 2),
            "jumlah_fasilitas_kesehatan": total_fasilitas,
            "jumlah_sekolah": number(item.get("jumlah_sekolah")),
            "peserta_didik": number(item.get("peserta_didik")),
            "kategori": "Rasio tinggi" if rasio >= 10 else "Rasio rendah",
        })

    cache.set(REGIONAL_DATA_CACHE_KEY, result, REGIONAL_DATA_CACHE_TTL)

    return result


def pearson_correlation(x_values, y_values):
    """Menghitung korelasi Pearson tanpa library tambahan."""
    if len(x_values) < 2 or len(y_values) < 2:
        return 0

    x_mean = sum(x_values) / len(x_values)
    y_mean = sum(y_values) / len(y_values)

    numerator = sum(
        (x - x_mean) * (y - y_mean)
        for x, y in zip(x_values, y_values)
    )

    x_denominator = sqrt(sum((x - x_mean) ** 2 for x in x_values))
    y_denominator = sqrt(sum((y - y_mean) ** 2 for y in y_values))

    denominator = x_denominator * y_denominator

    if denominator == 0:
        return 0

    return numerator / denominator


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    data = get_regional_data()

    total_penduduk = sum(row["penduduk"] for row in data)
    total_pbi = sum(row["pbi_jk"] for row in data)
    total_pkh = sum(row["pkh"] for row in data)
    total_sembako = sum(row["sembako"] for row in data)
    total_fasilitas = sum(row["jumlah_fasilitas_kesehatan"] for row in data)
    total_sekolah = sum(row["jumlah_sekolah"] for row in data)

    return JsonResponse({
        "kpi": [
            {
                "id": "penduduk",
                "icon": "users",
                "color": "blue",
                "title": "Jumlah Penduduk",
                "value": total_penduduk,
                "change": None,
                "changeType": "neutral",
                "changeLabel": "Data penduduk",
            },
            {
                "id": "pbi-jk",
                "icon": "heart-handshake",
                "color": "rose",
                "title": "Penerima PBI-JK",
                "value": total_pbi,
                "change": None,
                "changeType": "neutral",
                "changeLabel": "Data program",
            },
            {
                "id": "pkh",
                "icon": "hand-coins",
                "color": "amber",
                "title": "Penerima PKH",
                "value": total_pkh,
                "change": None,
                "changeType": "neutral",
                "changeLabel": "Data program",
            },
            {
                "id": "sembako",
                "icon": "shopping-basket",
                "color": "green",
                "title": "Penerima Sembako",
                "value": total_sembako,
                "change": None,
                "changeType": "neutral",
                "changeLabel": "Data program",
            },
            {
                "id": "fasilitas",
                "icon": "hospital",
                "color": "purple",
                "title": "Fasilitas Kesehatan",
                "value": total_fasilitas,
                "change": None,
                "changeType": "neutral",
                "changeLabel": "Data fasilitas",
            },
            {
                "id": "sekolah",
                "icon": "school",
                "color": "cyan",
                "title": "Jumlah Sekolah",
                "value": total_sekolah,
                "change": None,
                "changeType": "neutral",
                "changeLabel": "Data pendidikan",
            },
        ],
        "total_penduduk": total_penduduk,
        "total_penerima_pbi_jk": total_pbi,
        "total_penerima_pkh": total_pkh,
        "total_penerima_sembako": total_sembako,
        "total_fasilitas_kesehatan": total_fasilitas,
        "total_sekolah": total_sekolah,
        "jumlah_kecamatan": len(data),
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_trend(request):
    rows = fetch_all("""
        SELECT
            COALESCE(SUM(jumlah_202302), 0) AS penduduk_202302,
            COALESCE(SUM(jumlah_202401), 0) AS penduduk_202401,
            COALESCE(SUM(laki_laki_202302), 0) AS laki_202302,
            COALESCE(SUM(laki_laki_202401), 0) AS laki_202401,
            COALESCE(SUM(perempuan_202302), 0) AS perempuan_202302,
            COALESCE(SUM(perempuan_202401), 0) AS perempuan_202401
        FROM pertumbuhan_penduduk
    """)

    row = rows[0] if rows else {}

    total_2023 = number(row.get("penduduk_202302"))
    total_2024 = number(row.get("penduduk_202401"))

    difference = total_2024 - total_2023
    percentage = (
        (difference / total_2023) * 100
        if total_2023 > 0 else 0
    )

    return JsonResponse({
        "years": ["Februari 2023", "Januari 2024"],
        "series": [
            {
                "name": "Laki-laki",
                "data": [
                    number(row.get("laki_202302")),
                    number(row.get("laki_202401")),
                ],
                "color": "#3B82F6",
            },
            {
                "name": "Perempuan",
                "data": [
                    number(row.get("perempuan_202302")),
                    number(row.get("perempuan_202401")),
                ],
                "color": "#EC4899",
            },
        ],
        "summary": [
            {
                "name": "Jumlah Penduduk",
                "direction": "up" if difference > 0 else "down" if difference < 0 else "stable",
                "label": f"{percentage:+.2f}% dibanding Februari 2023",
            }
        ],
        "total_2023": total_2023,
        "total_2024": total_2024,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_correlation(request):
    data = get_regional_data()

    variables = {
        "Jumlah Penduduk": [row["penduduk"] for row in data],
        "Akumulasi Penerima Program Bansos": [row["total_bansos"] for row in data],
        "Fasilitas Kesehatan": [row["jumlah_fasilitas_kesehatan"] for row in data],
        "Jumlah Sekolah": [row["jumlah_sekolah"] for row in data],
    }

    target = variables["Akumulasi Penerima Program Bansos"]

    matrix = []

    for name, values in variables.items():
        score = pearson_correlation(values, target)
        matrix.append({
            "variable": name,
            "score": round(score, 3),
        })

    highest = max(
        matrix,
        key=lambda item: abs(item["score"])
    ) if matrix else {
        "variable": "Belum tersedia",
        "score": 0,
    }

    return JsonResponse({
        "matrix": matrix,
        "highest": {
            **highest,
            "description": (
                "Korelasi dihitung dari data antar kecamatan. "
                "Korelasi menunjukkan hubungan statistik, bukan sebab-akibat."
            ),
        },
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_top_insight(request):
    data = get_regional_data()

    valid = [row for row in data if row["penduduk"] > 0]

    if not valid:
        return JsonResponse({
            "title": "Data belum tersedia",
            "text": "Belum ada data penduduk dan bantuan sosial pada tingkat kecamatan yang dapat dibandingkan.",
        })

    highest = max(valid, key=lambda row: row["rasio_penerima_bansos"])

    return JsonResponse({
        "title": f"Rasio penerima program tertinggi: {highest['nama']}",
        "text": (
            f"{highest['nama']} memiliki rasio akumulasi penerima program "
            f"bantuan sosial sebesar {highest['rasio_penerima_bansos']:.2f}% "
            f"terhadap jumlah penduduk. Angka ini merupakan rasio penerima "
            f"program, bukan persentase penduduk miskin."
        ),
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_recommendations(request):
    data = get_regional_data()
    valid = [row for row in data if row["penduduk"] > 0]

    if not valid:
        return JsonResponse([], safe=False)

    highest_ratio = max(valid, key=lambda row: row["rasio_penerima_bansos"])
    lowest_ratio = min(valid, key=lambda row: row["rasio_penerima_bansos"])
    highest_population = max(valid, key=lambda row: row["penduduk"])

    recommendations = [
        {
            "number": 1,
            "title": "Perhatikan persebaran penerima bantuan",
            "description": (
                f"Lakukan peninjauan data program bantuan sosial di "
                f"{highest_ratio['nama']}, yang memiliki rasio penerima "
                f"program tertinggi."
            ),
        },
        {
            "number": 2,
            "title": "Validasi data penerima program",
            "description": (
                "Periksa kemungkinan penerima yang tercatat pada lebih dari "
                "satu program sebelum menggunakan akumulasi sebagai jumlah individu."
            ),
        },
        {
            "number": 3,
            "title": "Perbarui dan evaluasi data wilayah",
            "description": (
                f"Prioritaskan pemutakhiran data penduduk di "
                f"{highest_population['nama']} dan bandingkan dengan "
                f"wilayah yang memiliki rasio penerima program lebih rendah, "
                f"seperti {lowest_ratio['nama']}."
            ),
        },
    ]

    return JsonResponse(recommendations, safe=False)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_map(request):
    data = get_regional_data()

    return JsonResponse({
        "wilayah": data,
        "indikator": "rasio_penerima_bansos",
        "keterangan": (
            "Rasio akumulasi penerima PBI-JK, PKH, dan sembako "
            "terhadap jumlah penduduk. Bukan persentase penduduk miskin."
        ),
    })
