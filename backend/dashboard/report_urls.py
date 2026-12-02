from django.urls import path
from . import report_views

urlpatterns = [
    path("", report_views.report_list_create, name="report-list-create"),
    path("summary", report_views.report_summary, name="report-summary"),
    path("chart", report_views.report_chart, name="report-chart"),
    path("<int:pk>/download", report_views.report_download, name="report-download"),
]
