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
        ("Ekonomi Kreatif", "Ekonomi Kreatif"),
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
