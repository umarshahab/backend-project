
from rest_framework import serializers

from .models import Recommendation


class RecommendationSerializer(serializers.ModelSerializer):
    targetWaktu = serializers.CharField(
        source="target_waktu",
        required=False,
        allow_blank=True,
    )

    catatanAksi = serializers.CharField(
        source="catatan_aksi",
        required=False,
        allow_blank=True,
    )

    sumberAnalisis = serializers.CharField(
        source="sumber_analisis",
        required=False,
        allow_blank=True,
    )

    detailSekolah = serializers.JSONField(
        source="detail_sekolah",
        required=False,
    )

    createdAt = serializers.DateTimeField(
        source="created_at",
        read_only=True,
    )

    updatedAt = serializers.DateTimeField(
        source="updated_at",
        read_only=True,
    )

    class Meta:
        model = Recommendation
        fields = [
            "id",
            "judul",
            "deskripsi",
            "prioritas",
            "kategori",
            "sektor",
            "lokasi",
            "dampak",
            "targetWaktu",
            "opd",
            "confidence",
            "status",
            "catatanAksi",
            "sumberAnalisis",
            "detailSekolah",
            "tanggal_diterapkan",
            "createdAt",
            "updatedAt",
        ]
        read_only_fields = [
            "id",
            "createdAt",
            "updatedAt",
        ]
