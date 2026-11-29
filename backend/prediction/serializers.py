
from rest_framework import serializers


class PredictionResponseSerializer(serializers.Serializer):
    success = serializers.BooleanField()
    model = serializers.CharField()
    status = serializers.CharField()
    jumlah_kelurahan = serializers.IntegerField()
    jumlah_cluster = serializers.IntegerField()
    hasil = serializers.ListField(
        child=serializers.DictField()
    )


class PredictionReadinessSerializer(serializers.Serializer):
    siap = serializers.BooleanField()
    jumlah_kelurahan = serializers.IntegerField()
    jumlah_kecamatan = serializers.IntegerField()
    kolom_tidak_tersedia = serializers.ListField(
        child=serializers.CharField()
    )
    kolom_kosong = serializers.ListField(
        child=serializers.CharField()
    )
    pesan = serializers.CharField()
