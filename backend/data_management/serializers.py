from rest_framework import serializers
from .models import Wilayah
from .models import Category

class WilayahSerializer(serializers.ModelSerializer):
    class Meta:
        model = Wilayah
        fields = [
            "kode_wilayah",
            "nama_wilayah",
            "tingkat_wilayah",
        ]

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "description",
            "icon",
            "status",
            "total_files",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "total_files",
            "created_at",
            "updated_at",
        ]