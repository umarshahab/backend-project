from django.urls import path

from .views import (
    WilayahListAPIView,
    ImportWilayahCSVAPIView,
    CategoryListCreateAPIView,
    CategoryDetailAPIView,
)

from .data_table_views import (
    DataTableDatasetAPIView,
    DataTableAPIView,
    DataTableExportAPIView,
)

urlpatterns = [
    path(
        "wilayah/",
        WilayahListAPIView.as_view(),
        name="wilayah-list",
    ),
    path(
        "import/wilayah/",
        ImportWilayahCSVAPIView.as_view(),
        name="import-wilayah-csv",
    ),

    # Kategori Data
    path(
        "categories/",
        CategoryListCreateAPIView.as_view(),
        name="category-list-create",
    ),
    path(
        "categories/<int:pk>/",
        CategoryDetailAPIView.as_view(),
        name="category-detail",
    ),
        # Data Table
    path(
        "data/datasets/",
        DataTableDatasetAPIView.as_view(),
        name="data-datasets",
    ),
    path(
        "data/table/",
        DataTableAPIView.as_view(),
        name="data-table",
    ),
    path(
        "data/export/",
        DataTableExportAPIView.as_view(),
        name="data-export",
    ),
]