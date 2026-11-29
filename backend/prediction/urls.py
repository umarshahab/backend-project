from django.urls import path

from prediction import views


urlpatterns = [
    path(
        "readiness/",
        views.prediction_readiness,
        name="prediction-readiness",
    ),
    path(
        "cluster/",
        views.prediction_cluster,
        name="prediction-cluster",
    ),
]
