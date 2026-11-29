from django.urls import path

from analysis import views


urlpatterns = [
    path(
        "overview/",
        views.analysis_overview,
        name="analysis-overview",
    ),
    path(
        "readiness/",
        views.analysis_readiness,
        name="analysis-readiness",
    ),
]
