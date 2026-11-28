from django.urls import path

from .views import (
    WilayahListAPIView,
    ImportWilayahCSVAPIView,
)

urlpatterns = [
    path("wilayah/", WilayahListAPIView.as_view(), name="wilayah-list"),
    path("import/wilayah/", ImportWilayahCSVAPIView.as_view(), name="import-wilayah-csv"),
]