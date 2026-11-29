from django.contrib import admin
from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "instansi",
        "jabatan",
        "updated_at",
    )

    search_fields = (
        "user__username",
        "user__email",
        "instansi",
        "jabatan",
    )

    list_filter = ("instansi",)
