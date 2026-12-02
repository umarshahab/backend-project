from django.urls import path
from . import insight_views

urlpatterns = [
    path("", insight_views.get_insights, name="get-insights"),
]