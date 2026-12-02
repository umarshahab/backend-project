
from io import BytesIO

from django.db import connection
from django.http import HttpResponse

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from dashboard.audit import record_activity

from .views import CategoryPermission


# =========================================================
# REGISTRY DATASET
# Hanya tabel yang sudah tersedia di Supabase.
# Nama tabel tidak pernah diambil langsung dari request.
# =========================================================

DATASETS = {
    "sekolah": {
        "category": "Pendidikan",
        "label": "Data Sekolah",
        "table": "sekolah",
        "has_year": False,
        "fields": [
            "npsn",
            "nama_satuan_pendidikan",
            "bentuk_pendidikan",
            "status_sekolah",
            "jenjang_pendidikan",
            "peserta_didik",
        ],
    },
    "kerusakan_sarana_pendidikan": {
        "category": "Pendidikan",
        "label": "Kerusakan Sarana Pendidikan",
        "table": "kerusakan_sarana_pendidikan",
        "has_year": True,
        "fields": [
            "npsn",
            "nama_satuan_pendidikan",
            "bentuk_pendidikan",
            "status_sekolah",
            "tahun",
            "ruang_kelas_baik",
            "ruang_kelas_rusak_ringan",
            "ruang_kelas_rusak_sedang",
            "ruang_kelas_rusak_berat",
            "ruang_kelas_rusak_total",
            "ruang_perpus_baik",
            "ruang_perpus_rusak_ringan",
            "ruang_perpus_rusak_sedang",
            "ruang_perpus_rusak_berat",
            "ruang_perpus_rusak_total",
            "ruang_guru_baik",
            "ruang_guru_rusak_ringan",
            "ruang_guru_rusak_sedang",
            "ruang_guru_rusak_berat",
            "ruang_guru_rusak_total",
            "ruang_tu_baik",
            "ruang_tu_rusak_ringan",
            "ruang_tu_rusak_sedang",
            "ruang_tu_rusak_berat",
            "ruang_tu_rusak_total",
            "data_toilet",
        ],
    },
    "fasilitas_kesehatan": {
        "category": "Kesehatan",
        "label": "Fasilitas Kesehatan",
        "table": "fasilitas_kesehatan",
        "has_year": False,
        "fields": [
            "rumah_sakit_umum",
            "rumah_sakit_khusus",
            "puskesmas_rawat_inap",
            "puskesmas_non_rawat_inap",
            "klinik_pratama",
            "posyandu",
        ],
    },
    "imunisasi": {
        "category": "Kesehatan",
        "label": "Data Imunisasi",
        "table": "imunisasi",
        "has_year": False,
        "fields": [
            "imunisasi_laki_laki",
            "imunisasi_perempuan",
            "total_bayi_terimunisasi",
        ],
    },
    "penyakit": {
        "category": "Kesehatan",
        "label": "Data Penyakit",
        "table": "penyakit",
        "has_year": False,
        "fields": [
            "nama_penyakit",
            "jumlah_laki_laki",
            "jumlah_perempuan",
            "total_kasus",
        ],
    },
    "bantuan_sosial": {
        "category": "Sosial",
        "label": "Bantuan Sosial",
        "table": "bantuan_sosial",
        "has_year": False,
        "fields": [
            "jumlah_pbi_jk",
            "jumlah_bansos_pkh",
            "jumlah_bansos_sembako",
        ],
    },
    "disabilitas": {
        "category": "Sosial",
        "label": "Data Disabilitas",
        "table": "disabilitas",
        "has_year": False,
        "fields": [
            "disabilitas_fisik",
            "disabilitas_ganda_multi",
            "disabilitas_intelektual",
            "disabilitas_mental",
            "disabilitas_sensorik_netra",
            "disabilitas_sensorik_rungu",
            "disabilitas_sensorik_wicara",
            "grand_total",
        ],
    },
    "penduduk_jenis_kelamin": {
        "category": "Kependudukan",
        "label": "Penduduk Berdasarkan Jenis Kelamin",
        "table": "penduduk_jenis_kelamin",
        "has_year": False,
        "fields": [
            "laki_laki",
            "perempuan",
            "jumlah",
        ],
    },
    "pertumbuhan_penduduk": {
        "category": "Kependudukan",
        "label": "Pertumbuhan Penduduk",
        "table": "pertumbuhan_penduduk",
        "has_year": False,
        "fields": [
            "laki_laki_202302",
            "perempuan_202302",
            "jumlah_202302",
            "laki_laki_202401",
            "perempuan_202401",
            "jumlah_202401",
            "laju_pertumbuhan_laki",
            "laju_pertumbuhan_perempuan",
            "laju_pertumbuhan_total",
        ],
    },
    "pekerjaan_penduduk": {
        "category": "Kependudukan",
        "label": "Tenaga Kerja & Pekerjaan Penduduk",
        "table": "pekerjaan_penduduk",
        "has_year": True,
        "fields": [
            "tahun",
            "kategori_pekerjaan",
            "jumlah_laki_laki",
            "jumlah_perempuan",
            "jumlah",
        ],
    },
    "status_pernikahan": {
        "category": "Kependudukan",
        "label": "Status Pernikahan Penduduk",
        "table": "status_pernikahan",
        "has_year": False,
        "fields": [
            "belum_kawin",
            "kawin_nikah",
            "cerai_hidup",
            "cerai_mati",
            "belum_ditentukan",
            "grand_total",
        ],
    },
}


CATEGORY_NAMES = [
    "Pendidikan",
    "Kesehatan",
    "Sosial",
    "Kependudukan",
]


FIELD_LABELS = {
    "nama_wilayah": "Nama Wilayah",
    "tingkat_wilayah": "Tingkat Wilayah",
    "kode_wilayah": "Kode Wilayah",
    "npsn": "NPSN",
    "nama_satuan_pendidikan": "Nama Satuan Pendidikan",
    "bentuk_pendidikan": "Bentuk Pendidikan",
    "status_sekolah": "Status Sekolah",
    "jenjang_pendidikan": "Jenjang Pendidikan",
    "peserta_didik": "Peserta Didik",
    "tahun": "Tahun",
    "rumah_sakit_umum": "Rumah Sakit Umum",
    "rumah_sakit_khusus": "Rumah Sakit Khusus",
    "puskesmas_rawat_inap": "Puskesmas Rawat Inap",
    "puskesmas_non_rawat_inap": "Puskesmas Non Rawat Inap",
    "klinik_pratama": "Klinik Pratama",
    "posyandu": "Posyandu",
    "imunisasi_laki_laki": "Imunisasi Laki-laki",
    "imunisasi_perempuan": "Imunisasi Perempuan",
    "total_bayi_terimunisasi": "Total Bayi Terimunisasi",
    "nama_penyakit": "Nama Penyakit",
    "jumlah_laki_laki": "Jumlah Laki-laki",
    "jumlah_perempuan": "Jumlah Perempuan",
    "total_kasus": "Total Kasus",
    "jumlah_pbi_jk": "Jumlah PBI-JK",
    "jumlah_bansos_pkh": "Jumlah Bansos PKH",
    "jumlah_bansos_sembako": "Jumlah Bansos Sembako",
    "disabilitas_fisik": "Disabilitas Fisik",
    "disabilitas_ganda_multi": "Disabilitas Ganda/Multi",
    "disabilitas_intelektual": "Disabilitas Intelektual",
    "disabilitas_mental": "Disabilitas Mental",
    "disabilitas_sensorik_netra": "Disabilitas Sensorik Netra",
    "disabilitas_sensorik_rungu": "Disabilitas Sensorik Rungu",
    "disabilitas_sensorik_wicara": "Disabilitas Sensorik Wicara",
    "grand_total": "Grand Total",
    "laki_laki": "Laki-laki",
    "perempuan": "Perempuan",
    "jumlah": "Jumlah",
    "laki_laki_202302": "Laki-laki Februari 2023",
    "perempuan_202302": "Perempuan Februari 2023",
    "jumlah_202302": "Jumlah Februari 2023",
    "laki_laki_202401": "Laki-laki Januari 2024",
    "perempuan_202401": "Perempuan Januari 2024",
    "jumlah_202401": "Jumlah Januari 2024",
    "laju_pertumbuhan_laki": "Laju Pertumbuhan Laki-laki",
    "laju_pertumbuhan_perempuan": "Laju Pertumbuhan Perempuan",
    "laju_pertumbuhan_total": "Laju Pertumbuhan Total",
    "kategori_pekerjaan": "Kategori Pekerjaan",
    "belum_kawin": "Belum Kawin",
    "kawin_nikah": "Kawin / Nikah",
    "cerai_hidup": "Cerai Hidup",
    "cerai_mati": "Cerai Mati",
    "belum_ditentukan": "Belum Ditentukan",
    "ruang_kelas_baik": "Ruang Kelas Baik",
    "ruang_kelas_rusak_ringan": "Ruang Kelas Rusak Ringan",
    "ruang_kelas_rusak_sedang": "Ruang Kelas Rusak Sedang",
    "ruang_kelas_rusak_berat": "Ruang Kelas Rusak Berat",
    "ruang_kelas_rusak_total": "Total Ruang Kelas Rusak",
    "ruang_perpus_baik": "Ruang Perpustakaan Baik",
    "ruang_perpus_rusak_ringan": "Ruang Perpustakaan Rusak Ringan",
    "ruang_perpus_rusak_sedang": "Ruang Perpustakaan Rusak Sedang",
    "ruang_perpus_rusak_berat": "Ruang Perpustakaan Rusak Berat",
    "ruang_perpus_rusak_total": "Total Ruang Perpustakaan Rusak",
    "ruang_guru_baik": "Ruang Guru Baik",
    "ruang_guru_rusak_ringan": "Ruang Guru Rusak Ringan",
    "ruang_guru_rusak_sedang": "Ruang Guru Rusak Sedang",
    "ruang_guru_rusak_berat": "Ruang Guru Rusak Berat",
    "ruang_guru_rusak_total": "Total Ruang Guru Rusak",
    "ruang_tu_baik": "Ruang TU Baik",
    "ruang_tu_rusak_ringan": "Ruang TU Rusak Ringan",
    "ruang_tu_rusak_sedang": "Ruang TU Rusak Sedang",
    "ruang_tu_rusak_berat": "Ruang TU Rusak Berat",
    "ruang_tu_rusak_total": "Total Ruang TU Rusak",
    "data_toilet": "Data Toilet",
}


def get_dataset_columns(dataset):
    keys = [
        "nama_wilayah",
        "tingkat_wilayah",
        "kode_wilayah",
        *dataset["fields"],
    ]

    return [
        {
            "key": key,
            "label": FIELD_LABELS.get(
                key,
                key.replace("_", " ").title(),
            ),
        }
        for key in keys
    ]


def get_dataset_rows(dataset_key, params):
    dataset = DATASETS[dataset_key]
    table_name = dataset["table"]

    # Nama tabel berasal dari registry statis, bukan request user.
    sql = f"""
        SELECT
            data.*,
            wilayah.nama_wilayah,
            wilayah.tingkat_wilayah
        FROM "{table_name}" AS data
        LEFT JOIN "wilayah" AS wilayah
            ON data.kode_wilayah = wilayah.kode_wilayah
    """

    query_params = []

    # Filter tahun hanya untuk dataset yang memiliki kolom tahun.
    if dataset["has_year"]:
        year = params.get("tahun")

        if year:
            try:
                year = int(year)
            except (TypeError, ValueError):
                raise ValueError("Parameter tahun harus berupa angka.")

            sql += " WHERE data.tahun = %s"
            query_params.append(year)

    sql += """
        ORDER BY wilayah.nama_wilayah NULLS LAST, data.id
    """

    with connection.cursor() as cursor:
        cursor.execute(sql, query_params)
        field_names = [column[0] for column in cursor.description]
        rows = [
            dict(zip(field_names, row))
            for row in cursor.fetchall()
        ]

    # Pencarian dilakukan pada hasil data yang sudah diambil.
    search = (params.get("q") or "").strip().lower()

    if search:
        rows = [
            row
            for row in rows
            if any(
                search in str(value).lower()
                for value in row.values()
                if value is not None
            )
        ]

    return dataset, rows


class DataTablePermissionMixin:
    authentication_classes = [SessionAuthentication]
    permission_classes = [CategoryPermission]


class DataTableDatasetAPIView(
    DataTablePermissionMixin,
    APIView,
):
    def get(self, request):
        category_filter = request.query_params.get("category")

        datasets = []

        for key, item in DATASETS.items():
            if category_filter and item["category"] != category_filter:
                continue

            datasets.append({
                "key": key,
                "label": item["label"],
                "category": item["category"],
                "has_year": item["has_year"],
            })

        return Response({
            "categories": CATEGORY_NAMES,
            "datasets": datasets,
        })


class DataTableAPIView(
    DataTablePermissionMixin,
    APIView,
):
    def get(self, request):
        dataset_key = request.query_params.get("dataset")

        if not dataset_key:
            return Response(
                {"detail": "Parameter dataset wajib diisi."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if dataset_key not in DATASETS:
            return Response(
                {"detail": "Dataset tidak ditemukan."},
                status=status.HTTP_404_NOT_FOUND,
            )

        dataset_config = DATASETS[dataset_key]
        category_filter = request.query_params.get("category")

        if (
            category_filter
            and category_filter != dataset_config["category"]
        ):
            return Response(
                {"detail": "Dataset tidak termasuk kategori tersebut."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            dataset, rows = get_dataset_rows(
                dataset_key,
                request.query_params,
            )
        except ValueError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        unique_regions = {
            row.get("kode_wilayah")
            for row in rows
            if row.get("kode_wilayah")
        }

        return Response({
            "category": dataset["category"],
            "dataset": dataset_key,
            "dataset_label": dataset["label"],
            "columns": get_dataset_columns(dataset),
            "results": rows,
            "count": len(rows),
            "summary": {
                "total_records": len(rows),
                "wilayah_terdata": len(unique_regions),
            },
            "has_year": dataset["has_year"],
        })


class DataTableExportAPIView(
    DataTablePermissionMixin,
    APIView,
):
    def get(self, request):
        dataset_key = request.query_params.get("dataset")

        if not dataset_key or dataset_key not in DATASETS:
            return Response(
                {"detail": "Dataset tidak valid atau belum dipilih."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        dataset_config = DATASETS[dataset_key]
        category_filter = request.query_params.get("category")

        if (
            category_filter
            and category_filter != dataset_config["category"]
        ):
            return Response(
                {"detail": "Dataset tidak termasuk kategori tersebut."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            dataset, rows = get_dataset_rows(
                dataset_key,
                request.query_params,
            )
        except ValueError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        columns = get_dataset_columns(dataset)

        workbook = Workbook()
        worksheet = workbook.active
        worksheet.title = "Data"

        headers = [column["label"] for column in columns]
        worksheet.append(headers)

        for cell in worksheet[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(
                fill_type="solid",
                fgColor="1F4E78",
            )
            cell.alignment = Alignment(
                horizontal="center",
                vertical="center",
            )

        for row in rows:
            worksheet.append([
                row.get(column["key"])
                for column in columns
            ])

        worksheet.freeze_panes = "A2"
        worksheet.auto_filter.ref = worksheet.dimensions

        for column_cells in worksheet.columns:
            column_letter = column_cells[0].column_letter
            max_length = max(
                len(str(cell.value or ""))
                for cell in column_cells
            )
            worksheet.column_dimensions[column_letter].width = min(
                max(max_length + 2, 12),
                40,
            )

        output = BytesIO()
        workbook.save(output)
        output.seek(0)

        filename = f"{dataset_key}.xlsx"

        record_activity(
            request,
            "mengekspor tabel data ke Excel",
            f"{dataset['label']} ({filename})",
            "Pengolahan Data",
        )

        response = HttpResponse(
            output.getvalue(),
            content_type=(
                "application/vnd.openxmlformats-officedocument."
                "spreadsheetml.sheet"
            ),
        )
        response["Content-Disposition"] = (
            f'attachment; filename="{filename}"'
        )

        return response
