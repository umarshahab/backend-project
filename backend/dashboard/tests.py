from types import SimpleNamespace
from unittest.mock import patch

import pandas as pd
from django.core.cache import cache
from django.test import SimpleTestCase
from django.urls import resolve
from rest_framework.test import APIRequestFactory, force_authenticate

from analysis.views import analysis_overview
from dashboard import insight_views, views as dashboard_views
from prediction.views import prediction_cluster


def _sample_kelurahan_df():
    rows = []
    for i in range(1, 37):
        kec_idx = (i - 1) % 7 + 1
        high_group = i <= 18
        rows.append({
            "kode_wilayah": f"14720{kec_idx}10{i:02d}",
            "nama_sumber": f"KELURAHAN {i}",
            "kecamatan_induk": f"KECAMATAN {kec_idx}",
            "bansos_pbi_jk": (3500 + i * 120) if high_group else (200 + i * 10),
            "bansos_pkh": (700 + i * 25) if high_group else (20 + i * 2),
            "bansos_sembako": (900 + i * 30) if high_group else (35 + i * 3),
            "disabilitas_grand_total": (85 + i * 3) if high_group else (5 + (i % 4)),
            "penduduk_jumlah_penduduk": 5000 + i * 150,
        })
    return pd.DataFrame(rows)


def _sample_imunisasi_df():
    rows = [
        {
            "kode_wilayah": f"14720{i}",
            "nama_wilayah": f"KECAMATAN {i}",
            "tingkat_wilayah": "KECAMATAN",
            "imunisasi_laki_laki": 100 + i * 5,
            "imunisasi_perempuan": 95 + i * 4,
            "total_bayi_terimunisasi": 195 + i * 9,
        }
        for i in range(1, 8)
    ]
    rows.append({
        "kode_wilayah": "1472",
        "nama_wilayah": "KOTA DUMAI",
        "tingkat_wilayah": "KOTA",
        "imunisasi_laki_laki": 800,
        "imunisasi_perempuan": 760,
        "total_bayi_terimunisasi": 1560,
    })
    return pd.DataFrame(rows)


class InsightAndPerformanceTests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        self.factory = APIRequestFactory()
        self.user = SimpleNamespace(is_authenticated=True, is_active=True)

    def tearDown(self):
        cache.clear()

    def _auth_get(self, path, params=None):
        request = self.factory.get(path, params or {})
        force_authenticate(request, user=self.user)
        return request

    def test_insights_url_resolves_once(self):
        match = resolve("/api/insights/")
        self.assertEqual(match.url_name, "get-insights")

        from config import urls as root_urls

        insight_patterns = [
            pattern for pattern in root_urls.urlpatterns
            if str(pattern.pattern) == "api/insights/"
        ]
        self.assertEqual(len(insight_patterns), 1)

    def test_get_insights_runs_single_query_and_uses_cache(self):
        df = _sample_kelurahan_df()
        df_imu = _sample_imunisasi_df()
        kelurahan_calls = 0

        def fake_query(sql):
            nonlocal kelurahan_calls
            if "FROM wilayah w" in sql and "bantuan_sosial" in sql:
                kelurahan_calls += 1
                return df.copy()
            if "FROM imunisasi" in sql:
                return df_imu.copy()
            return pd.DataFrame()

        mock_agg = {
            "total": 12,
            "baru": 4,
            "tersimpan": 3,
            "diterapkan": 4,
            "diabaikan": 1,
        }

        with (
            patch("prediction.data_adapter.execute_query", side_effect=fake_query),
            patch("dashboard.models.Recommendation.objects.aggregate", return_value=mock_agg),
            patch("dashboard.insight_views.get_regional_data", return_value=[]),
        ):
            resp1 = insight_views.get_insights(self._auth_get("/api/insights/"))
            self.assertEqual(resp1.status_code, 200)
            self.assertEqual(kelurahan_calls, 1)
            self.assertEqual(resp1.data["jumlah_kelurahan"], 36)
            self.assertEqual(len(resp1.data["daftar_kelurahan"]), 36)
            self.assertEqual(len(resp1.data["profil_cluster"]), 2)
            self.assertEqual(len(resp1.data["perbandingan_indikator"]), 5)
            self.assertIn("ringkasan_outlier", resp1.data)
            self.assertIn("ringkasan_sektoral", resp1.data)
            self.assertIn("kpis", resp1.data)
            self.assertIn("sorotanUtama", resp1.data)
            self.assertIn("sintesisKebijakan", resp1.data)
            self.assertIn("temuanSektor", resp1.data)
            self.assertEqual(resp1.data["ringkasan_sektoral"]["rekomendasi_db"]["total"], 12)

            # Warm cache hit must not hit DB again
            resp2 = insight_views.get_insights(self._auth_get("/api/insights/"))
            self.assertEqual(resp2.status_code, 200)
            self.assertEqual(kelurahan_calls, 1)
            self.assertEqual(resp2.data, resp1.data)

            # Category filter reads from cached base payload without extra DB query
            resp_filtered = insight_views.get_insights(
                self._auth_get("/api/insights/", {"kategori": "Sosial"})
            )
            self.assertEqual(resp_filtered.status_code, 200)
            self.assertEqual(kelurahan_calls, 1)
            self.assertTrue(
                all("Sosial" in item["kategori"] for item in resp_filtered.data["temuanSektor"])
            )

            # Explicit refresh runs 1 kelurahan DB query again
            resp3 = insight_views.get_insights(
                self._auth_get("/api/insights/", {"refresh": "1"})
            )
            self.assertEqual(resp3.status_code, 200)
            self.assertEqual(kelurahan_calls, 2)

    def test_get_insights_empty_data_returns_422(self):
        with patch(
            "prediction.data_adapter.execute_query",
            return_value=pd.DataFrame(),
        ):
            resp = insight_views.get_insights(self._auth_get("/api/insights/"))
            self.assertEqual(resp.status_code, 422)
            self.assertFalse(resp.data["success"])

    def test_analysis_overview_deduplicates_queries_and_caches(self):
        df_kel = _sample_kelurahan_df()
        df_imu = _sample_imunisasi_df()
        call_count = 0

        def fake_query(sql):
            nonlocal call_count
            call_count += 1
            if "FROM imunisasi" in sql:
                return df_imu.copy()
            return df_kel.copy()

        with (
            patch("prediction.data_adapter.execute_query", side_effect=fake_query),
            patch("analysis.views.get_regional_data", return_value=[]),
            patch("analysis.views.get_data_tenaga_kerja", return_value=pd.DataFrame()),
            patch("analysis.views.get_data_pertumbuhan_penduduk", return_value=pd.DataFrame()),
        ):
            resp1 = analysis_overview(self._auth_get("/api/analysis/overview/"))
            self.assertEqual(resp1.status_code, 200)
            self.assertEqual(call_count, 2)
            self.assertIn("profil_cluster", resp1.data)
            self.assertIn("enam_pertanyaan", resp1.data)
            self.assertEqual(len(resp1.data["enam_pertanyaan"]), 6)
            self.assertEqual(
                [q["id"] for q in resp1.data["enam_pertanyaan"]],
                ["P1", "P2", "P3", "P4", "P5", "P6"],
            )
            self.assertEqual(
                resp1.data["enam_pertanyaan"][0]["metode"],
                "Integrasi Data dan Statistik Deskriptif",
            )
            self.assertEqual(
                resp1.data["enam_pertanyaan"][4]["metode"],
                "Gap Analysis dan Rule-Based Screening",
            )
            self.assertNotIn("skor_wsm", str(resp1.data["enam_pertanyaan"][4]))
            for q in resp1.data["enam_pertanyaan"][:4]:
                self.assertIn("kecamatan_list", q)
                if q["tabel"]:
                    self.assertIn("nilai_kecamatan", q["tabel"][0])
            self.assertEqual(
                resp1.data["enam_pertanyaan"][5]["metode"],
                "Rule-Based Recommendation Engine",
            )

            resp2 = analysis_overview(self._auth_get("/api/analysis/overview/"))
            self.assertEqual(resp2.status_code, 200)
            self.assertEqual(call_count, 2)

    def test_prediction_cluster_runs_single_query_and_caches(self):
        df_kel = _sample_kelurahan_df()
        call_count = 0

        def fake_query(_sql):
            nonlocal call_count
            call_count += 1
            return df_kel.copy()

        with patch("prediction.data_adapter.execute_query", side_effect=fake_query):
            resp1 = prediction_cluster(self._auth_get("/api/prediction/cluster/"))
            self.assertEqual(resp1.status_code, 200)
            self.assertEqual(call_count, 1)

            resp2 = prediction_cluster(self._auth_get("/api/prediction/cluster/"))
            self.assertEqual(resp2.status_code, 200)
            self.assertEqual(call_count, 1)

    def test_dashboard_regional_data_single_query_and_cached(self):
        sample_rows = [
            {
                "kode_wilayah": "147201",
                "nama_wilayah": "Dumai Barat",
                "penduduk": 50000,
                "laki_laki": 25500,
                "perempuan": 24500,
                "pbi_jk": 4000,
                "pkh": 1000,
                "sembako": 1500,
                "disabilitas": 120,
                "tenaga_kerja_total": 48000,
                "belum_bekerja": 20000,
                "bekerja": 24000,
                "rumah_sakit_umum": 1,
                "rumah_sakit_khusus": 0,
                "puskesmas_rawat_inap": 1,
                "puskesmas_non_rawat_inap": 1,
                "klinik_pratama": 3,
                "posyandu": 20,
                "total_bayi_terimunisasi": 350,
                "jumlah_sekolah": 18,
                "jumlah_sekolah_sd_smp": 15,
                "peserta_didik": 6200,
                "ruang_baik": 100,
                "ruang_rusak": 80,
            }
        ]
        with patch("dashboard.views.fetch_all", return_value=sample_rows) as mocked_fetch:
            resp1 = dashboard_views.dashboard_summary(
                self._auth_get("/api/dashboard/summary")
            )
            self.assertEqual(resp1.status_code, 200)
            self.assertEqual(mocked_fetch.call_count, 1)

            resp2 = dashboard_views.dashboard_top_insight(
                self._auth_get("/api/dashboard/top-insight")
            )
            self.assertEqual(resp2.status_code, 200)
            self.assertEqual(mocked_fetch.call_count, 1)

            resp_map = dashboard_views.dashboard_map(
                self._auth_get("/api/dashboard/map")
            )
            self.assertEqual(resp_map.status_code, 200)
            self.assertEqual(mocked_fetch.call_count, 1)

    def test_infrastruktur_recommendation_includes_damaged_schools_and_percent(self):
        from dashboard.models import Recommendation
        from dashboard.recommendation_views import generate_rekomendasi_infrastruktur
        from dashboard.serializers import RecommendationSerializer

        df_pend = pd.DataFrame([
            {
                "kode_wilayah": "147201",
                "nama_kecamatan": "DUMAI BARAT",
                "jumlah_sekolah": 3,
                "ruang_kelas_baik": 12,
                "rusak_ringan": 2,
                "rusak_sedang": 2,
                "rusak_berat": 2,
                "total_ruang_rusak": 6,
                "total_ruang_kelas": 18,
                "daftar_sekolah": [
                    {
                        "npsn": "10400001",
                        "nama_sekolah": "SDN 01 DUMAI BARAT",
                        "jenjang": "SD",
                        "ruang_kelas_baik": 8,
                        "rusak_ringan": 0,
                        "rusak_sedang": 0,
                        "rusak_berat": 0,
                        "total_ruang_rusak": 0,
                    },
                    {
                        "npsn": "10400002",
                        "nama_sekolah": "SMPN 02 DUMAI BARAT",
                        "jenjang": "SMP",
                        "ruang_kelas_baik": 2,
                        "rusak_ringan": 1,
                        "rusak_sedang": 1,
                        "rusak_berat": 2,
                        "total_ruang_rusak": 4,
                    },
                    {
                        "npsn": "10400003",
                        "nama_sekolah": "SDN 03 DUMAI BARAT",
                        "jenjang": "SD",
                        "ruang_kelas_baik": 2,
                        "rusak_ringan": 1,
                        "rusak_sedang": 1,
                        "rusak_berat": 0,
                        "total_ruang_rusak": 2,
                    },
                ],
            },
            *[
                {
                    "kode_wilayah": f"14720{i}",
                    "nama_kecamatan": f"KECAMATAN {i}",
                    "jumlah_sekolah": 1,
                    "ruang_kelas_baik": 10,
                    "rusak_ringan": 0,
                    "rusak_sedang": 0,
                    "rusak_berat": 0,
                    "total_ruang_rusak": 0,
                    "total_ruang_kelas": 10,
                    "daftar_sekolah": [],
                }
                for i in range(2, 8)
            ],
        ])

        with patch(
            "dashboard.recommendation_views.get_data_pendidikan_sd",
            return_value=df_pend,
        ):
            daftar = generate_rekomendasi_infrastruktur()

        self.assertEqual(len(daftar), 1)
        item = daftar[0]
        self.assertEqual(item["kategori"], "Infrastruktur")
        self.assertEqual(len(item["detail_sekolah"]), 2)
        self.assertEqual(item["detail_sekolah"][0]["nama_sekolah"], "SMPN 02 DUMAI BARAT")
        self.assertAlmostEqual(item["detail_sekolah"][0]["persen_rusak"], 66.67, places=2)
        self.assertEqual(item["detail_sekolah"][1]["nama_sekolah"], "SDN 03 DUMAI BARAT")
        self.assertAlmostEqual(item["detail_sekolah"][1]["persen_rusak"], 50.0, places=2)

        serializer = RecommendationSerializer(
            Recommendation(
                judul=item["judul"],
                deskripsi=item["deskripsi"],
                prioritas=item["prioritas"],
                kategori=item["kategori"],
                sektor=item["sektor"],
                lokasi=item["lokasi"],
                dampak=item["dampak"],
                target_waktu=item["target_waktu"],
                opd=item["opd"],
                detail_sekolah=item["detail_sekolah"],
            )
        )
        self.assertEqual(len(serializer.data["detailSekolah"]), 2)
        self.assertEqual(
            serializer.data["detailSekolah"][0]["persen_rusak"],
            66.67,
        )
        self.assertIn("SMPN 02 DUMAI BARAT (SMP): 66.67%", item["deskripsi"])
        self.assertIn("SDN 03 DUMAI BARAT (SD): 50.00%", item["deskripsi"])

    def test_reports_activity_and_system_logs_urls_and_permissions(self):
        from dashboard.audit_views import activity_log_list, system_logs_view
        from dashboard.report_views import report_list_create

        self.assertEqual(resolve("/api/reports/").func, report_list_create)
        self.assertEqual(resolve("/api/activity-logs/").func, activity_log_list)
        self.assertEqual(resolve("/api/system-logs/").func, system_logs_view)

        non_admin_user = SimpleNamespace(
            is_authenticated=True,
            is_active=True,
            is_superuser=False,
            groups=SimpleNamespace(filter=lambda **_kwargs: SimpleNamespace(exists=lambda: False)),
        )
        req = self.factory.get("/api/system-logs/")
        force_authenticate(req, user=non_admin_user)
        resp = system_logs_view(req)
        self.assertEqual(resp.status_code, 403)

    def test_security_hardening_permissions_headers_and_login_ratelimit(self):
        import json
        from django.http import HttpResponse
        from config.middleware import SecurityHeadersMiddleware
        from data_management.views import ImportWilayahCSVAPIView, WilayahListAPIView
        from authentication.views import login_view

        anon_req = self.factory.get("/api/wilayah/")
        self.assertIn(WilayahListAPIView.as_view()(anon_req).status_code, (401, 403))

        anon_import = self.factory.post("/api/import/wilayah/")
        self.assertIn(ImportWilayahCSVAPIView.as_view()(anon_import).status_code, (401, 403))

        middleware = SecurityHeadersMiddleware(lambda _req: HttpResponse("ok"))
        auth_resp = middleware(self.factory.get("/api/auth/me/"))
        self.assertEqual(auth_resp["X-Content-Type-Options"], "nosniff")
        self.assertIn("geolocation=()", auth_resp["Permissions-Policy"])
        self.assertIn("no-store", auth_resp["Cache-Control"])

        with patch("django.contrib.auth.models.User.objects.filter") as mock_filter:
            mock_filter.return_value.first.return_value = None
            for idx in range(10):
                req = self.factory.post(
                    "/api/auth/login/",
                    data=json.dumps({"email": "brute@dumai.go.id", "password": "wrong"}),
                    content_type="application/json",
                )
                req._dont_enforce_csrf_checks = True
                r = login_view(req)
                self.assertEqual(r.status_code, 401, f"Attempt {idx}")

            blocked_req = self.factory.post(
                "/api/auth/login/",
                data=json.dumps({"email": "brute@dumai.go.id", "password": "wrong"}),
                content_type="application/json",
            )
            blocked_req._dont_enforce_csrf_checks = True
            blocked = login_view(blocked_req)
            self.assertEqual(blocked.status_code, 429)

    def test_geo_kecamatan_returns_feature_collection(self):
        resp = dashboard_views.geo_kecamatan(self._auth_get("/api/geo/kecamatan"))
        self.assertEqual(resp.status_code, 200)
        payload = resp.json() if hasattr(resp, "json") else __import__("json").loads(resp.content)
        self.assertEqual(payload.get("type"), "FeatureCollection")
        self.assertEqual(len(payload.get("features", [])), 7)

    def test_p6_engine_recommendations_match_analysis_p6(self):
        from dashboard.recommendation_views import generate_rekomendasi_p6_engine

        df_kel = _sample_kelurahan_df()
        regional_rows = [
            {
                "kode_wilayah": f"14720{i}",
                "nama": f"KECAMATAN {i}",
                "ruang_rusak_sd_smp": 30.0 if i == 1 else 5.0,
                "total_ruang_sd_smp": 50.0,
                "persen_rusak_sd_smp": 60.0 if i == 1 else 10.0,
            }
            for i in range(1, 8)
        ]

        with (
            patch("prediction.data_adapter.execute_query", return_value=df_kel.copy()),
            patch("dashboard.recommendation_views.get_regional_data", return_value=regional_rows),
            patch("dashboard.recommendation_views.get_data_pendidikan_sd", return_value=pd.DataFrame()),
        ):
            daftar, _ = generate_rekomendasi_p6_engine()

        self.assertGreaterEqual(len(daftar), 1)
        infra = [d for d in daftar if d["kategori"] == "Infrastruktur"]
        self.assertEqual(len(infra), 1)
        self.assertIn("KECAMATAN 1", infra[0]["lokasi"])
        self.assertEqual(infra[0]["sumber_analisis"], "RULE_BASED_ENGINE_P6")
