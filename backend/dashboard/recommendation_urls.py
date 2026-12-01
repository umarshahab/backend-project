from django.urls import path
from . import recommendation_views

urlpatterns = [
    path(
        "",
        recommendation_views.recommendation_list_create,
        name="recommendation-list-create",
    ),
    path(
        "generate/",
        recommendation_views.recommendation_generate,
        name="recommendation-generate",
    ),
    path(
        "<int:pk>/",
        recommendation_views.recommendation_detail,
        name="recommendation-detail",
    ),
]
