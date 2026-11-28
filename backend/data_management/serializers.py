
from rest_framework import serializers

from .models import Wilayah


class WilayahSerializer(serializers.ModelSerializer):
    class Meta:
        model = Wilayah
        fields = [
            "kode_wilayah",
            "nama_wilayah",
            "tingkat_wilayah",
        ]
