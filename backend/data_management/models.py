
from django.db import models


class Wilayah(models.Model):
    kode_wilayah = models.CharField(
        max_length=50,
        primary_key=True,
        db_column="kode_wilayah",
    )
    nama_wilayah = models.CharField(
        max_length=255,
        db_column="nama_wilayah",
    )
    tingkat_wilayah = models.CharField(
        max_length=20,
        db_column="tingkat_wilayah",
    )

    class Meta:
        managed = False
        db_table = "wilayah"

    def __str__(self):
        return self.nama_wilayah

class UnmanagedModel(models.Model):
    id = models.BigIntegerField(primary_key=True)

    class Meta:
        abstract = True
        managed = False


class BantuanSosial(UnmanagedModel):
    kode_wilayah = models.CharField(max_length=255)
    jumlah_pbi_jk = models.IntegerField(null=True, blank=True)
    jumlah_bansos_pkh = models.IntegerField(null=True, blank=True)
    jumlah_bansos_sembako = models.IntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "bantuan_sosial"


class Disabilitas(UnmanagedModel):
    kode_wilayah = models.CharField(max_length=255)
    disabilitas_fisik = models.IntegerField(null=True, blank=True)
    disabilitas_ganda_multi = models.IntegerField(null=True, blank=True)
    disabilitas_intelektual = models.IntegerField(null=True, blank=True)
    disabilitas_mental = models.IntegerField(null=True, blank=True)
    disabilitas_sensorik_netra = models.IntegerField(null=True, blank=True)
    disabilitas_sensorik_rungu = models.IntegerField(null=True, blank=True)
    disabilitas_sensorik_wicara = models.IntegerField(null=True, blank=True)
    grand_total = models.IntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "disabilitas"


class FasilitasKesehatan(UnmanagedModel):
    kode_wilayah = models.CharField(max_length=255)
    rumah_sakit_umum = models.IntegerField(null=True, blank=True)
    rumah_sakit_khusus = models.IntegerField(null=True, blank=True)
    puskesmas_rawat_inap = models.IntegerField(null=True, blank=True)
    puskesmas_non_rawat_inap = models.IntegerField(null=True, blank=True)
    klinik_pratama = models.IntegerField(null=True, blank=True)
    posyandu = models.IntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "fasilitas_kesehatan"


class Imunisasi(UnmanagedModel):
    kode_wilayah = models.CharField(max_length=255)
    imunisasi_laki_laki = models.IntegerField(null=True, blank=True)
    imunisasi_perempuan = models.IntegerField(null=True, blank=True)
    total_bayi_terimunisasi = models.IntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "imunisasi"


class Penyakit(UnmanagedModel):
    kode_wilayah = models.CharField(max_length=255)
    kasus_ispa = models.IntegerField(null=True, blank=True)
    kasus_dbd = models.IntegerField(null=True, blank=True)
    kasus_diabetes = models.IntegerField(null=True, blank=True)
    kasus_hipertensi = models.IntegerField(null=True, blank=True)
    total_kasus_penyakit = models.IntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "penyakit"


class PendudukJenisKelamin(UnmanagedModel):
    kode_wilayah = models.CharField(max_length=255)
    laki_laki = models.BigIntegerField(null=True, blank=True)
    perempuan = models.BigIntegerField(null=True, blank=True)
    jumlah = models.BigIntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "penduduk_jenis_kelamin"


class PertumbuhanPenduduk(UnmanagedModel):
    kode_wilayah = models.CharField(max_length=255)
    laki_laki_202302 = models.BigIntegerField(null=True, blank=True)
    perempuan_202302 = models.BigIntegerField(null=True, blank=True)
    jumlah_202302 = models.BigIntegerField(null=True, blank=True)
    laki_laki_202401 = models.BigIntegerField(null=True, blank=True)
    perempuan_202401 = models.BigIntegerField(null=True, blank=True)
    jumlah_202401 = models.BigIntegerField(null=True, blank=True)
    laju_pertumbuhan_laki = models.DecimalField(
        max_digits=20, decimal_places=6, null=True, blank=True
    )
    laju_pertumbuhan_perempuan = models.DecimalField(
        max_digits=20, decimal_places=6, null=True, blank=True
    )
    laju_pertumbuhan_total = models.DecimalField(
        max_digits=20, decimal_places=6, null=True, blank=True
    )

    class Meta:
        managed = False
        db_table = "pertumbuhan_penduduk"

class PesertaDidik(UnmanagedModel):
    npsn = models.CharField(max_length=255, null=True, blank=True)
    nama_satuan_pendidikan = models.CharField(max_length=255)
    bentuk_pendidikan = models.CharField(max_length=255, null=True, blank=True)
    status_sekolah = models.CharField(max_length=255, null=True, blank=True)
    kode_wilayah = models.CharField(max_length=255, null=True, blank=True)
    jenjang_pendidikan = models.CharField(max_length=255)
    peserta_didik = models.IntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "sekolah"


class KerusakanSaranaPendidikan(UnmanagedModel):
    npsn = models.CharField(max_length=255, null=True, blank=True)
    nama_satuan_pendidikan = models.CharField(max_length=255)
    bentuk_pendidikan = models.CharField(max_length=255, null=True, blank=True)
    status_sekolah = models.CharField(max_length=255, null=True, blank=True)
    kode_wilayah = models.CharField(max_length=255, null=True, blank=True)
    tahun = models.IntegerField()

    ruang_kelas_baik = models.IntegerField(null=True, blank=True)
    ruang_kelas_rusak_ringan = models.IntegerField(null=True, blank=True)
    ruang_kelas_rusak_sedang = models.IntegerField(null=True, blank=True)
    ruang_kelas_rusak_berat = models.IntegerField(null=True, blank=True)
    ruang_kelas_rusak_total = models.IntegerField(null=True, blank=True)

    ruang_perpus_baik = models.IntegerField(null=True, blank=True)
    ruang_perpus_rusak_ringan = models.IntegerField(null=True, blank=True)
    ruang_perpus_rusak_sedang = models.IntegerField(null=True, blank=True)
    ruang_perpus_rusak_berat = models.IntegerField(null=True, blank=True)
    ruang_perpus_rusak_total = models.IntegerField(null=True, blank=True)

    ruang_guru_baik = models.IntegerField(null=True, blank=True)
    ruang_guru_rusak_ringan = models.IntegerField(null=True, blank=True)
    ruang_guru_rusak_sedang = models.IntegerField(null=True, blank=True)
    ruang_guru_rusak_berat = models.IntegerField(null=True, blank=True)
    ruang_guru_rusak_total = models.IntegerField(null=True, blank=True)

    ruang_tu_baik = models.IntegerField(null=True, blank=True)
    ruang_tu_rusak_ringan = models.IntegerField(null=True, blank=True)
    ruang_tu_rusak_sedang = models.IntegerField(null=True, blank=True)
    ruang_tu_rusak_berat = models.IntegerField(null=True, blank=True)
    ruang_tu_rusak_total = models.IntegerField(null=True, blank=True)

    data_toilet = models.IntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "kerusakan_sarana_pendidikan"


# MODEL KATEGORI DATA
class Category(models.Model):
    STATUS_CHOICES = [
        ("Aktif", "Aktif"),
        ("Perbaikan", "Perbaikan"),
        ("Draft", "Draft"),
    ]

    name = models.CharField(max_length=50)
    description = models.TextField(blank=True, default="")
    icon = models.CharField(max_length=50, default="users")

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Aktif",
    )

    total_files = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "data_management_category"
        ordering = ["-updated_at"]

    def __str__(self):
        return self.name


class DatasetUpload(models.Model):
    STATUS_CHOICES = [
        ("ready", "Siap Diproses"),
        ("processing", "Diproses"),
        ("success", "Selesai"),
        ("error", "Gagal"),
    ]

    name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=20, default="csv")
    size_label = models.CharField(max_length=50, default="0 KB")
    category = models.CharField(max_length=50, default="Kependudukan")
    dataset_key = models.CharField(max_length=100)
    uploader = models.CharField(max_length=150, default="Admin")
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ready",
    )
    progress = models.PositiveIntegerField(default=100)
    rows_count = models.PositiveIntegerField(default=0)
    preview_json = models.JSONField(default=dict, blank=True)
    match_report_json = models.JSONField(default=dict, blank=True)
    parsed_rows_json = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "data_management_dataset_upload"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.dataset_key})"
