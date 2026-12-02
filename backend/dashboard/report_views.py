import csv
import io
from collections import Counter

from django.conf import settings
from django.core.cache import cache
from django.db.models import Count
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .audit import record_activity
from .models import Recommendation, Report
from .views import get_regional_data


BULAN_ID = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
]


def _format_dt_id(dt):
    local_dt = timezone.localtime(dt)
    bulan = BULAN_ID[local_dt.month]
    return f"{local_dt.day:02d} {bulan} {local_dt.year}, {local_dt.strftime('%H:%M')}"


def _build_executive_summary(category: str, period: str, region: str, include_ai: bool) -> dict:
    """Menyusun ringkasan data riil Kota Dumai dari database untuk laporan."""
    try:
        regional_rows = get_regional_data() or []
    except Exception:
        regional_rows = []

    target_region = (region or "Seluruh Kota Dumai").strip()
    is_all_regions = target_region.lower().startswith("seluruh")

    if is_all_regions:
        scoped_rows = regional_rows
    else:
        scoped_rows = [
            row
            for row in regional_rows
            if target_region.lower() in str(row.get("nama_wilayah", "")).lower()
        ] or regional_rows

    total_penduduk = sum(int(r.get("penduduk") or 0) for r in scoped_rows)
    total_pbi = sum(int(r.get("pbi_jk") or 0) for r in scoped_rows)
    total_pkh = sum(int(r.get("pkh") or 0) for r in scoped_rows)
    total_sembako = sum(int(r.get("sembako") or 0) for r in scoped_rows)
    total_disabilitas = sum(int(r.get("disabilitas") or 0) for r in scoped_rows)
    total_bekerja = sum(int(r.get("bekerja") or 0) for r in scoped_rows)
    total_belum_bekerja = sum(int(r.get("belum_bekerja") or 0) for r in scoped_rows)
    total_sekolah_sd_smp = sum(int(r.get("jumlah_sekolah_sd_smp") or 0) for r in scoped_rows)
    total_ruang_baik = sum(int(r.get("ruang_baik") or 0) for r in scoped_rows)
    total_ruang_rusak = sum(int(r.get("ruang_rusak") or 0) for r in scoped_rows)
    total_faskes = sum(
        int(r.get("rumah_sakit_umum") or 0)
        + int(r.get("rumah_sakit_khusus") or 0)
        + int(r.get("puskesmas_rawat_inap") or 0)
        + int(r.get("puskesmas_non_rawat_inap") or 0)
        + int(r.get("klinik_pratama") or 0)
        + int(r.get("posyandu") or 0)
        for r in scoped_rows
    )
    total_imunisasi = sum(int(r.get("total_bayi_terimunisasi") or 0) for r in scoped_rows)

    persen_rusak = (
        round(100.0 * total_ruang_rusak / (total_ruang_baik + total_ruang_rusak), 2)
        if (total_ruang_baik + total_ruang_rusak) > 0
        else 0.0
    )

    cat_lower = (category or "").lower()
    if "infrastruktur" in cat_lower or "pendidikan" in cat_lower:
        highlights = [
            f"Cakupan Wilayah: {target_region} ({len(scoped_rows)} kecamatan terdata, periode {period}).",
            f"Kondisi Sarana SD-SMP: {total_sekolah_sd_smp:,} sekolah terdata dengan {total_ruang_rusak:,} ruang kelas rusak dari {total_ruang_baik + total_ruang_rusak:,} total ruang ({persen_rusak:.2f}%).",
            f"Total Penduduk Wilayah: {total_penduduk:,} jiwa dengan fasilitas pendidikan dan akses pendukung.",
        ]
    elif "tenaga" in cat_lower:
        highlights = [
            f"Cakupan Wilayah: {target_region} ({len(scoped_rows)} kecamatan terdata, periode {period}).",
            f"Struktur Tenaga Kerja: {total_bekerja:,} penduduk bekerja dan {total_belum_bekerja:,} belum/tidak bekerja.",
            f"Basis Kependudukan: {total_penduduk:,} jiwa tercatat dalam agregat daerah.",
        ]
    elif "kesehatan" in cat_lower:
        highlights = [
            f"Cakupan Wilayah: {target_region} ({len(scoped_rows)} kecamatan terdata, periode {period}).",
            f"Fasilitas Kesehatan & Imunisasi: {total_faskes:,} unit layanan kesehatan aktif dan {total_imunisasi:,} bayi terimunisasi.",
            f"Populasi Cakupan: {total_penduduk:,} jiwa serta {total_pbi:,} penerima jaminan kesehatan PBI-JK.",
        ]
    else:
        highlights = [
            f"Cakupan Wilayah: {target_region} ({len(scoped_rows)} kecamatan terdata, periode {period}).",
            f"Pencatatan Bantuan Sosial: PBI-JK {total_pbi:,}, PKH {total_pkh:,}, Sembako {total_sembako:,}, dan {total_disabilitas:,} penyandang disabilitas.",
            f"Ketenagakerjaan & Infrastruktur: {total_bekerja:,} bekerja dan {total_ruang_rusak:,} ruang kelas SD-SMP rusak ({persen_rusak:.2f}%).",
        ]

    recommendations_qs = Recommendation.objects.all()
    if category:
        cat_match = recommendations_qs.filter(kategori__iexact=category)
        if cat_match.exists():
            recommendations_qs = cat_match
    if not is_all_regions:
        reg_match = recommendations_qs.filter(lokasi__icontains=target_region)
        if reg_match.exists():
            recommendations_qs = reg_match

    rec_items = []
    if include_ai:
        for rec in recommendations_qs.order_by("prioritas", "-created_at")[:5]:
            entry = f"[{rec.prioritas}] {rec.judul} ({rec.lokasi}) — OPD: {rec.opd}"
            if rec.detail_sekolah:
                top_schools = ", ".join(
                    f"{s.get('nama_sekolah')} ({s.get('persen_rusak')}%)"
                    for s in rec.detail_sekolah[:3]
                )
                entry += f" | Sekolah prioritas: {top_schools}"
            rec_items.append(entry)

    return {
        "region": target_region,
        "period": period,
        "highlights": highlights,
        "recommendations": rec_items,
        "metrics": {
            "penduduk": total_penduduk,
            "pbi_jk": total_pbi,
            "pkh": total_pkh,
            "sembako": total_sembako,
            "disabilitas": total_disabilitas,
            "bekerja": total_bekerja,
            "belum_bekerja": total_belum_bekerja,
            "sekolah_sd_smp": total_sekolah_sd_smp,
            "ruang_rusak": total_ruang_rusak,
            "persen_rusak": persen_rusak,
            "faskes": total_faskes,
            "imunisasi": total_imunisasi,
        },
    }


def _serialize_report(report: Report) -> dict:
    return {
        "id": report.id,
        "title": report.title,
        "category": report.category,
        "period": report.period,
        "format": report.format,
        "region": report.region,
        "includeAI": report.include_ai,
        "status": report.status,
        "created_at": _format_dt_id(report.created_at),
        "created_at_iso": timezone.localtime(report.created_at).isoformat(),
        "executive_summary": report.executive_summary or {},
    }


def _ensure_initial_reports():
    if Report.objects.exists():
        return
    baselines = [
        ("Laporan Kondisi Kerentanan Sosial & Bansos Kota Dumai 2025", "Kemiskinan", "2025", "PDF", "Seluruh Kota Dumai"),
        ("Rekap Kerusakan Ruang Kelas SD-SMP Kota Dumai 2025", "Infrastruktur", "2025", "Excel", "Seluruh Kota Dumai"),
        ("Pemetaan Fasilitas Kesehatan & Imunisasi Kota Dumai 2025", "Kesehatan", "2025", "Word", "Seluruh Kota Dumai"),
        ("Profil Tenaga Kerja dan Penduduk Usia Produktif Kota Dumai 2025", "Tenaga Kerja", "2025", "PDF", "Seluruh Kota Dumai"),
    ]
    for title, category, period, fmt, region in baselines:
        Report.objects.create(
            title=title,
            category=category,
            period=period,
            format=fmt,
            region=region,
            include_ai=True,
            status="Selesai",
            executive_summary=_build_executive_summary(category, period, region, True),
        )


def _compute_report_summary() -> dict:
    reports = list(Report.objects.all())
    total = len(reports)
    pdf_count = sum(1 for r in reports if str(r.format).upper() == "PDF")
    pdf_percent = f"{round((pdf_count / total) * 100)}%" if total else "0%"

    cat_counts = Counter(r.category for r in reports if r.category)
    if cat_counts:
        top_sector, top_sector_count = cat_counts.most_common(1)[0]
    else:
        top_sector, top_sector_count = "Kemiskinan", 0

    return {
        "total": total,
        "pdf_percent": pdf_percent,
        "top_sector": top_sector,
        "top_sector_count": top_sector_count,
        "last_sync": _format_dt_id(reports[0].created_at) if reports else "Real-time",
    }


REPORTS_CACHE_KEY = "reports:list_base"


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def report_list_create(request):
    if request.method == "GET":
        cached = cache.get(REPORTS_CACHE_KEY)
        if cached is None:
            _ensure_initial_reports()
            reports = list(Report.objects.all())
            cached = {
                "results": [_serialize_report(r) for r in reports],
                "summary": _compute_report_summary(),
            }
            cache.set(REPORTS_CACHE_KEY, cached, timeout=120)

        results = cached["results"]
        q = (request.GET.get("q") or "").strip().lower()
        fmt = (request.GET.get("format") or "").strip().lower()
        category = (request.GET.get("category") or "").strip().lower()

        if q or (fmt and fmt != "semua") or (category and category != "semua"):
            results = [
                item
                for item in results
                if (not q or q in item["title"].lower())
                and (not fmt or fmt == "semua" or item["format"].lower() == fmt)
                and (not category or category == "semua" or item["category"].lower() == category)
            ]

        return Response({
            "count": len(results),
            "results": results,
            "summary": cached["summary"],
        })

    data = request.data or {}
    category = (data.get("category") or "Kemiskinan").strip()
    period = (data.get("period") or "2025").strip()
    fmt = (data.get("format") or "PDF").strip()
    if fmt not in {"PDF", "Excel", "Word"}:
        fmt = "PDF"
    region = (data.get("region") or "Seluruh Kota Dumai").strip()
    include_ai = bool(data.get("includeAI", True))
    title = (data.get("title") or "").strip() or f"Laporan Analisis {category} Kota Dumai ({period})"

    executive_summary = _build_executive_summary(category, period, region, include_ai)

    report = Report.objects.create(
        title=title[:255],
        category=category[:100],
        period=period[:50],
        format=fmt,
        region=region[:120],
        include_ai=include_ai,
        status="Selesai",
        executive_summary=executive_summary,
        created_by=request.user if request.user.is_authenticated else None,
    )

    record_activity(
        request,
        "menerbitkan dokumen laporan baru",
        report.title,
        "Laporan",
    )
    cache.delete(REPORTS_CACHE_KEY)

    return Response(_serialize_report(report), status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def report_summary(request):
    _ensure_initial_reports()
    latest = Report.objects.first()
    summary = _compute_report_summary()
    return Response({
        "title": latest.title if latest else "-",
        "created_at": _format_dt_id(latest.created_at) if latest else "-",
        "status": latest.status if latest else "Selesai",
        "metrics": {
            "temuan": summary["total"],
            "insight": Recommendation.objects.count(),
            "rekomendasi": Recommendation.objects.filter(status="diterapkan").count(),
            "halaman": summary["total"],
        },
        "summary": summary,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def report_chart(request):
    _ensure_initial_reports()
    rows = (
        Report.objects.values("category")
        .annotate(total=Count("id"))
        .order_by("-total")
    )
    return Response({
        "labels": [row["category"] for row in rows],
        "values": [row["total"] for row in rows],
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def report_download(request, pk):
    try:
        report = Report.objects.get(pk=pk)
    except Report.DoesNotExist:
        return Response(
            {"detail": "Dokumen laporan tidak ditemukan."},
            status=status.HTTP_404_NOT_FOUND,
        )

    summary = report.executive_summary or _build_executive_summary(
        report.category, report.period, report.region, report.include_ai
    )
    highlights = summary.get("highlights") or []
    recs = summary.get("recommendations") or []
    metrics = summary.get("metrics") or {}

    record_activity(
        request,
        f"mengunduh berkas laporan ({report.format})",
        report.title,
        "Laporan",
    )

    safe_name = "_".join(report.title.split()) or f"laporan_{report.id}"

    if report.format == "Excel":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Judul Laporan", report.title])
        writer.writerow(["Kategori", report.category])
        writer.writerow(["Periode", report.period])
        writer.writerow(["Wilayah", report.region])
        writer.writerow(["Waktu Terbit", _format_dt_id(report.created_at)])
        writer.writerow([])
        writer.writerow(["Indikator Ringkasan", "Nilai"])
        for k, v in metrics.items():
            writer.writerow([k, v])
        writer.writerow([])
        writer.writerow(["Temuan Utama"])
        for h in highlights:
            writer.writerow([h])
        writer.writerow([])
        writer.writerow(["Rekomendasi Terkait"])
        for rec in recs:
            writer.writerow([rec])

        response = HttpResponse(output.getvalue(), content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = f'attachment; filename="{safe_name}.csv"'
        return response

    lines = [
        "=" * 80,
        "PEMERINTAH KOTA DUMAI",
        "DINAS KOMUNIKASI, INFORMATIKA, STATISTIK DAN PERSANDIAN",
        "=" * 80,
        "",
        f"Nomor Dokumen : DISKOMINFO/TUAH/{timezone.localtime(report.created_at).year}/{report.id:04d}",
        f"Judul Berkas  : {report.title}",
        f"Kategori      : {report.category}",
        f"Periode Data  : {report.period}",
        f"Wilayah       : {report.region}",
        f"Format Berkas : {report.format}",
        f"Waktu Terbit  : {_format_dt_id(report.created_at)}",
        "",
        "1. RINGKASAN EKSEKUTIF",
        "-" * 80,
        *[f"- {h}" for h in highlights],
        "",
        "2. REKOMENDASI KEBIJAKAN TERPADU",
        "-" * 80,
        *([f"{idx}. {rec}" for idx, rec in enumerate(recs, 1)] or ["- Belum ada rekomendasi terkait."]),
        "",
        "-" * 80,
        "Diterbitkan melalui Sistem Informasi Terpadu Analisis Sektoral (SI TUAH) Kota Dumai.",
    ]
    ext = "doc" if report.format == "Word" else "txt"
    response = HttpResponse("\n".join(lines), content_type="text/plain; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{safe_name}.{ext}"'
    return response
