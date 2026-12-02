
import csv
import io
import logging

from collections import Counter

from django.core.cache import cache
from django.db import transaction
from rest_framework import generics, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Wilayah
from .serializers import WilayahSerializer

from rest_framework import generics
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import BasePermission
from rest_framework.pagination import PageNumberPagination

from .models import Category
from .serializers import CategorySerializer
from dashboard.audit import record_activity

logger = logging.getLogger(__name__)


class CategoryPermission(BasePermission):
    """
    Admin dan superuser: CRUD kategori.
    Operator dan Viewer: hanya membaca kategori.
    """

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated:
            return False

        # Superuser memiliki hak akses penuh.
        if user.is_superuser:
            return True

        # Periksa grup pengguna.
        groups = user.groups.values_list("name", flat=True)

        if request.method in ("GET", "HEAD", "OPTIONS"):
            return any(
                group in ("Admin", "Operator", "Viewer")
                for group in groups
            )

        return "Admin" in groups



class CategoryPagination(PageNumberPagination):
    page_size = 100


class CategoryListCreateAPIView(generics.ListCreateAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    authentication_classes = [SessionAuthentication]
    permission_classes = [CategoryPermission]
    pagination_class = CategoryPagination

    def perform_create(self, serializer):
        obj = serializer.save()
        record_activity(
            self.request,
            "menambahkan kategori data rumpun",
            obj.name,
            "Kategori",
        )


class CategoryDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    authentication_classes = [SessionAuthentication]
    permission_classes = [CategoryPermission]

    def perform_update(self, serializer):
        obj = serializer.save()
        record_activity(
            self.request,
            "memperbarui kategori data rumpun",
            obj.name,
            "Kategori",
        )

    def perform_destroy(self, instance):
        name = instance.name
        instance.delete()
        record_activity(
            self.request,
            "menghapus kategori data rumpun",
            name,
            "Kategori",
        )


class WilayahListAPIView(generics.ListAPIView):
    serializer_class = WilayahSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        queryset = Wilayah.objects.all().order_by("nama_wilayah")

        tingkat = self.request.query_params.get("tingkat_wilayah")
        kode_induk = self.request.query_params.get("kode_induk")
        search = self.request.query_params.get("search")

        if tingkat:
            queryset = queryset.filter(
                tingkat_wilayah=tingkat.upper()
            )

        if kode_induk:
            queryset = queryset.filter(kode_induk=kode_induk)

        if search:
            queryset = queryset.filter(
                nama_wilayah__icontains=search
            )

        return queryset


class ImportWilayahCSVAPIView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [CategoryPermission]
    parser_classes = [MultiPartParser, FormParser]

    MAX_FILE_SIZE = 5 * 1024 * 1024
    MAX_ROWS = 10000

    REQUIRED_COLUMNS = {
        "kode_wilayah",
        "nama_wilayah",
        "tingkat_wilayah",
        "kode_induk",
    }

    def post(self, request):
        uploaded_file = request.FILES.get("file")

        if not uploaded_file:
            return self.error(
                "Unggah file CSV menggunakan field 'file'."
            )

        if not uploaded_file.name.lower().endswith(".csv"):
            return self.error("Format file harus CSV.")

        if uploaded_file.size > self.MAX_FILE_SIZE:
            return self.error("Ukuran file maksimal 5 MB.")

        try:
            content = uploaded_file.read().decode("utf-8-sig")
            reader = csv.DictReader(io.StringIO(content))

            if not reader.fieldnames:
                return self.error("CSV tidak memiliki header.")

            headers = {
                column.strip()
                for column in reader.fieldnames
                if column
            }

            missing = self.REQUIRED_COLUMNS - headers

            if missing:
                return self.error(
                    "Kolom CSV belum lengkap.",
                    {"kolom_kurang": sorted(missing)},
                )

            rows = []
            errors = []
            seen_codes = set()

            for row_number, raw_row in enumerate(reader, start=2):
                if row_number > self.MAX_ROWS + 1:
                    return self.error(
                        f"Maksimal {self.MAX_ROWS} baris data."
                    )

                row = {
                    (key or "").strip(): (value or "").strip()
                    for key, value in raw_row.items()
                    if key is not None
                }

                if not any(row.values()):
                    continue

                kode = row.get("kode_wilayah", "")
                nama = row.get("nama_wilayah", "")
                tingkat = row.get("tingkat_wilayah", "").upper()
                induk = row.get("kode_induk", "") or None

                if not kode or not nama or not tingkat:
                    errors.append({
                        "baris": row_number,
                        "error": "Kode, nama, dan tingkat wilayah wajib diisi.",
                    })
                    continue

                if len(kode) > 50 or len(nama) > 255:
                    errors.append({
                        "baris": row_number,
                        "error": "Kode atau nama terlalu panjang.",
                    })
                    continue

                if tingkat not in {"KOTA", "KECAMATAN", "KELURAHAN"}:
                    errors.append({
                        "baris": row_number,
                        "error": "Tingkat harus KOTA, KECAMATAN, atau KELURAHAN.",
                    })
                    continue

                if kode in seen_codes:
                    errors.append({
                        "baris": row_number,
                        "error": f"Kode duplikat: {kode}.",
                    })
                    continue

                seen_codes.add(kode)

                if tingkat == "KOTA" and induk:
                    errors.append({
                        "baris": row_number,
                        "error": "KOTA tidak boleh memiliki kode_induk.",
                    })
                    continue

                if tingkat != "KOTA" and not induk:
                    errors.append({
                        "baris": row_number,
                        "error": "KECAMATAN dan KELURAHAN wajib memiliki kode_induk.",
                    })
                    continue

                rows.append({
                    "kode_wilayah": kode,
                    "nama_wilayah": nama,
                    "tingkat_wilayah": tingkat,
                    "kode_induk": induk,
                    "_baris": row_number,
                })

            if errors:
                return self.error(
                    "Import dibatalkan karena ada baris tidak valid.",
                    {"detail_error": errors[:100]},
                )

            if not rows:
                return self.error("Tidak ada data untuk diimpor.")

            codes = [row["kode_wilayah"] for row in rows]

            existing = set(
                Wilayah.objects.filter(
                    kode_wilayah__in=codes
                ).values_list("kode_wilayah", flat=True)
            )

            if existing:
                return self.error(
                    "Sebagian kode wilayah sudah ada di database.",
                    {"kode_sudah_ada": sorted(existing)[:100]},
                )

            csv_by_code = {
                row["kode_wilayah"]: row for row in rows
            }

            parent_codes = {
                row["kode_induk"]
                for row in rows
                if row["kode_induk"]
            }

            db_parents = {
                item.kode_wilayah: item.tingkat_wilayah
                for item in Wilayah.objects.filter(
                    kode_wilayah__in=parent_codes
                )
            }

            expected_parent = {
                "KECAMATAN": "KOTA",
                "KELURAHAN": "KECAMATAN",
            }

            for row in rows:
                induk = row["kode_induk"]

                if not induk:
                    continue

                parent = csv_by_code.get(induk)
                parent_level = (
                    parent["tingkat_wilayah"]
                    if parent
                    else db_parents.get(induk)
                )

                if parent_level is None:
                    errors.append({
                        "baris": row["_baris"],
                        "error": f"Kode induk '{induk}' tidak ditemukan.",
                    })
                elif parent_level != expected_parent[row["tingkat_wilayah"]]:
                    errors.append({
                        "baris": row["_baris"],
                        "error": "Tingkat wilayah induk tidak sesuai.",
                    })

            if errors:
                return self.error(
                    "Relasi wilayah tidak valid.",
                    {"detail_error": errors[:100]},
                )

            with transaction.atomic():
                for level in ("KOTA", "KECAMATAN", "KELURAHAN"):
                    level_rows = [
                        row for row in rows
                        if row["tingkat_wilayah"] == level
                    ]

                    Wilayah.objects.bulk_create([
                        Wilayah(
                            kode_wilayah=row["kode_wilayah"],
                            nama_wilayah=row["nama_wilayah"],
                            tingkat_wilayah=row["tingkat_wilayah"],
                            kode_induk=row["kode_induk"],
                        )
                        for row in level_rows
                    ])

            counts = Counter(
                row["tingkat_wilayah"] for row in rows
            )

            cache.clear()

            return Response({
                "success": True,
                "message": "Import wilayah berhasil.",
                "total_data": len(rows),
                "rincian": {
                    "kota": counts["KOTA"],
                    "kecamatan": counts["KECAMATAN"],
                    "kelurahan": counts["KELURAHAN"],
                },
            }, status=status.HTTP_201_CREATED)

        except UnicodeDecodeError:
            return self.error("CSV harus menggunakan encoding UTF-8.")
        except Exception:
            logger.exception("Import CSV wilayah gagal.")
            return Response({
                "success": False,
                "message": "Import gagal. Periksa log terminal Django.",
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @staticmethod
    def error(message, details=None):
        result = {
            "success": False,
            "message": message,
        }

        if details is not None:
            result["details"] = details

        return Response(
            result,
            status=status.HTTP_400_BAD_REQUEST,
        )
