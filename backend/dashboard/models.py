from django.conf import settings
from django.db import models

class Recommendation(models.Model):

    PRIORITY_CHOICES = [
        ("Tinggi", "Tinggi"),
        ("Sedang", "Sedang"),
        ("Rendah", "Rendah"),
    ]

    STATUS_CHOICES = [
        ("baru", "Baru"),
        ("tersimpan", "Tersimpan"),
        ("diterapkan", "Diterapkan"),
        ("diabaikan", "Diabaikan"),
    ]

    KATEGORI_CHOICES = [
        ("Kemiskinan", "Kemiskinan"),
        ("Ketenagakerjaan", "Ketenagakerjaan"),
        ("Pendidikan", "Pendidikan"),
        ("Infrastruktur", "Infrastruktur"),
        ("Kesehatan", "Kesehatan"),
        ("Kependudukan", "Kependudukan"),
        ("Sosial", "Sosial"),
    ]

    judul = models.CharField(max_length=255)
    deskripsi = models.TextField()

    prioritas = models.CharField(
        max_length=20,
        choices=PRIORITY_CHOICES,
        default="Sedang",
    )

    kategori = models.CharField(
        max_length=50,
        choices=KATEGORI_CHOICES,
        default="Kependudukan",
    )

    sektor = models.CharField(max_length=100, blank=True)
    lokasi = models.CharField(max_length=255, blank=True)

    dampak = models.TextField(blank=True)
    target_waktu = models.CharField(max_length=100, blank=True)
    opd = models.CharField(max_length=150, blank=True)
    confidence = models.CharField(max_length=30, blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="baru",
    )

    catatan_aksi = models.TextField(blank=True)
    tanggal_diterapkan = models.DateField(null=True, blank=True)

    sumber_analisis = models.CharField(max_length=100, blank=True)
    detail_sekolah = models.JSONField(default=list, blank=True)

    source_key = models.CharField(
        max_length=150,
        unique=True,
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "dashboard_recommendation"
        ordering = ["-created_at"]

    def __str__(self):
        return self.judul


class Report(models.Model):
    FORMAT_CHOICES = [
        ("PDF", "PDF"),
        ("Excel", "Excel"),
        ("Word", "Word"),
    ]

    STATUS_CHOICES = [
        ("Diproses", "Diproses"),
        ("Selesai", "Selesai"),
    ]

    title = models.CharField(max_length=255)
    category = models.CharField(max_length=100, default="Kemiskinan")
    period = models.CharField(max_length=50, default="2025")
    format = models.CharField(max_length=20, choices=FORMAT_CHOICES, default="PDF")
    region = models.CharField(max_length=120, default="Seluruh Kota Dumai")
    include_ai = models.BooleanField(default=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="Selesai")
    executive_summary = models.JSONField(default=dict, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="generated_reports",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "dashboard_report"
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class ActivityLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="activity_logs",
    )
    user_name = models.CharField(max_length=150)
    action = models.CharField(max_length=255)
    target = models.CharField(max_length=255)
    module = models.CharField(max_length=60, db_index=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "dashboard_activity_log"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user_name} {self.action} {self.target}"


class SystemLog(models.Model):
    LEVEL_CHOICES = [
        ("INFO", "INFO"),
        ("SUCCESS", "SUCCESS"),
        ("WARN", "WARN"),
        ("ERROR", "ERROR"),
    ]

    level = models.CharField(max_length=15, choices=LEVEL_CHOICES, default="INFO", db_index=True)
    source = models.CharField(max_length=80, default="Django-Core")
    message = models.TextField()
    method = models.CharField(max_length=10, blank=True)
    path = models.CharField(max_length=255, blank=True)
    status_code = models.IntegerField(null=True, blank=True)
    duration_ms = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "dashboard_system_log"
        ordering = ["-created_at"]

    def __str__(self):
        return f"[{self.level}] [{self.source}] {self.message[:60]}"
