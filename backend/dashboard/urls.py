from django.urls import path
from . import views

urlpatterns = [
    path("summary", views.dashboard_summary, name="dashboard-summary"),
    path("trend", views.dashboard_trend, name="dashboard-trend"),
    path("correlation", views.dashboard_correlation, name="dashboard-correlation"),
    path("top-insight", views.dashboard_top_insight, name="dashboard-top-insight"),
    path("recommendations", views.dashboard_recommendations, name="dashboard-recommendations"),
    path("map", views.dashboard_map, name="dashboard-map"),
]
