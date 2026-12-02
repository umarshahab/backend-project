from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
from django.shortcuts import render


def import_wilayah_page(request):
    return render(request, "import_wilayah.html")


def home(request):
    return JsonResponse({
        "success": True,
        "message": "Backend SITUAH API berjalan",
        "endpoints": {
            "wilayah": "/api/wilayah/",
            "import_wilayah": "/api/import/wilayah/",
            "prediction": "/api/prediction/",
            "dashboard": "/api/dashboard/summary",
            "admin": "/admin/",
        }
    })


urlpatterns = [
    path("", home, name="home"),
    path("admin/", admin.site.urls),

    path("api/auth/", include("authentication.urls")),
    path("api/users/", include("authentication.user_urls")),

    path("api/insights/", include("dashboard.insight_urls")),

    path("api/prediction/", include("prediction.urls")),
    path("api/analysis/", include("analysis.urls")),

    path("api/dashboard/", include("dashboard.urls")),
    path("api/", include("data_management.urls")),

    path(
        "import-wilayah/",
        import_wilayah_page,
        name="import-wilayah-page",
    ),

    path(
        "api/recommendations/",
        include("dashboard.recommendation_urls"),
    ),
]
