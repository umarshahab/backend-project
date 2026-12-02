import React, { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart2,
  RefreshCw,
  AlertCircle,
  Download,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Calculator,
} from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { BarHorizontalChart } from '@/components/charts/BarHorizontalChart'
import { useUIStore } from '@/store/useUIStore'
import { analysisApi } from '@/api/analysis'

const numberFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
})

const formatValue = (value) => {
  if (value === null || value === undefined) return '-'
  const num = Number(value)
  return Number.isFinite(num) ? numberFormat.format(num) : String(value)
}

const indicatorLabels = {
  bansos_pbi_jk: 'Bantuan PBI-JK',
  bansos_pkh: 'Bantuan PKH',
  bansos_sembako: 'Bantuan Sembako',
  disabilitas_grand_total: 'Jumlah Disabilitas',
  penduduk_jumlah_penduduk: 'Jumlah Penduduk',
}

export function AnalysisPage() {
  const chartRef = useRef(null)
  const { addToast } = useUIStore()

  const [selectedQuestionId, setSelectedQuestionId] = useState('P3')
  const [showFullTables, setShowFullTables] = useState(false)

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['analysisOverview'],
    queryFn: analysisApi.getOverview,
    retry: false,
    refetchOnWindowFocus: false,
  })

  const isAnalyzing = isLoading || isFetching
  const summary = useMemo(() => data?.ringkasan || {}, [data?.ringkasan])
  const clusters = data?.hasil_cluster || []
  const statistics = data?.statistik_deskriptif || []
  const outlier = data?.outlier || {}
  const questions = useMemo(() => data?.lima_pertanyaan || [], [data?.lima_pertanyaan])

  const activeQuestion = useMemo(
    () => questions.find((q) => q.id === selectedQuestionId) || questions[0] || null,
    [questions, selectedQuestionId]
  )

  const visualizerData = useMemo(() => {
    if (!activeQuestion) return { labels: [], values: [], unitLabel: 'Nilai' }

    if (activeQuestion.id === 'P1') {
      const rows = activeQuestion.tabel || []
      return {
        labels: rows.map((r) => r.indikator),
        values: rows.map((r) => Math.abs(Number(r.spearman_rho || 0))),
        unitLabel: '|Spearman ρ|',
      }
    }
    if (activeQuestion.id === 'P2') {
      const rows = activeQuestion.tabel || []
      return {
        labels: rows.map((r) => r.indikator),
        values: rows.map((r) => Number(r.importance_persen || 0)),
        unitLabel: 'Importance (%)',
      }
    }
    if (activeQuestion.id === 'P3') {
      const dist = summary?.distribusi_cluster || {}
      return {
        labels: Object.keys(dist).map((c) => `Cluster ${c}`),
        values: Object.values(dist).map((v) => Number(v || 0)),
        unitLabel: 'Jumlah Kelurahan',
      }
    }
    if (activeQuestion.id === 'P4') {
      const rows = activeQuestion.tabel || []
      return {
        labels: rows.map((r) => r.nama_kecamatan),
        values: rows.map((r) => Number(r.skor_wsm || 0)),
        unitLabel: 'Skor WSM',
      }
    }
    const rows = activeQuestion.tabel || []
    return {
      labels: rows.map((r) => r.nama_sumber || r.nama_kelurahan || '-'),
      values: rows.map((r) => Number(r.jumlah_kondisi_terdeteksi || 0)),
      unitLabel: 'Flag Outlier',
    }
  }, [activeQuestion, summary])

  const fourMetrics = useMemo(() => {
    if (!data?.success) return []
    const dist = summary?.distribusi_cluster || {}
    return [
      { label: 'Kelurahan Dianalisis', value: formatValue(summary.jumlah_kelurahan ?? 0) },
      { label: 'Klaster C1 / C2 (AI)', value: `${dist.C1 ?? 0} / ${dist.C2 ?? 0}` },
      { label: 'Outlier (IQR/MAD)', value: `${summary.jumlah_kelurahan_outlier ?? 0} Kel` },
      {
        label: activeQuestion?.id === 'P2' ? 'R² MLR (Bersyarat)' : 'Cakupan Kecamatan',
        value:
          activeQuestion?.id === 'P2'
            ? formatValue(activeQuestion?.r2_mlr ?? 0)
            : formatValue(summary.jumlah_kecamatan ?? 7),
      },
    ]
  }, [data?.success, summary, activeQuestion])

  const handleExportPNG = () => {
    try {
      const chartInstance = chartRef.current
      if (!chartInstance) throw new Error('Canvas tidak ditemukan')
      const link = document.createElement('a')
      link.href = chartInstance.toBase64Image()
      link.download = `Analisis_${selectedQuestionId}_SITUAH.png`
      document.body.appendChild(link)
      link.click()
      link.remove()
      addToast({
        type: 'success',
        title: 'Grafik Diekspor',
        message: 'Visualisasi analitik berhasil diunduh.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Mengekspor',
        message: 'Grafik belum tersedia untuk diunduh.',
      })
    }
  }

  const errorMessage =
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    'Terjadi kesalahan ketika mengambil data analisis.'

  return (
    <div className="space-y-6">
      {/* PAGE HEADER (Sesuai Mockup Figma) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <BarChart2 className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Analisis Data
            </h1>
            <Badge variant="info" size="xs">AI + Perhitungan</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Pilih pertanyaan analisis dan metode yang ingin ditampilkan (hanya Klaster K-Means yang memakai AI).
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => refetch()}
          disabled={isAnalyzing}
          className="text-xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
          {isAnalyzing ? 'Memproses...' : 'Muat Ulang Data'}
        </Button>
      </div>

      {isLoading && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <RefreshCw className="w-7 h-7 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm font-semibold text-gray-700">Menjalankan analisis model dan perhitungan...</p>
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-red-800">Gagal Memuat Analisis</h3>
              <p className="text-xs text-red-700 mt-1">{errorMessage}</p>
              <Button variant="secondary" size="sm" onClick={() => refetch()} className="mt-3 text-xs">
                Coba Lagi
              </Button>
            </div>
          </div>
        </div>
      )}

      {data?.success && (
        <>
          {/* 2-COLUMN WORKSPACE (Sesuai Mockup Figma Analisis Data) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: Parameter Analisis */}
            <div className="lg:col-span-4 rounded-2xl border border-gray-200 bg-white p-5 space-y-4 shadow-2xs">
              <h2 className="text-sm font-bold text-gray-900">Parameter Analisis</h2>

              <div className="space-y-1.5">
                <label htmlFor="select-question" className="block text-xs font-semibold text-gray-600">
                  Pilih Fokus (5 Pertanyaan Detail)
                </label>
                <select
                  id="select-question"
                  value={selectedQuestionId}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="P1">1. Hubungan Indikator (Korelasi)</option>
                  <option value="P2">2. Indikator Penting (RF & MLR Bersyarat)</option>
                  <option value="P3">3. Pengelompokan Wilayah (AI K-Means)</option>
                  <option value="P4">4. Prioritas Wilayah (WSM)</option>
                  <option value="P5">5. Deteksi Pencilan / Outlier</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-gray-600">Metode & Sifat Analisis</span>
                <div className="px-3 py-2.5 rounded-lg border border-gray-200 bg-slate-50 text-xs text-gray-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{activeQuestion?.metode || 'K-Means D-Residual K2'}</span>
                    <Badge variant={activeQuestion?.id === 'P3' ? 'info' : 'neutral'} size="xs">
                      {activeQuestion?.id === 'P3' ? 'AI' : 'Perhitungan'}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-gray-600">Sumber Data Aktif</span>
                <div className="px-3 py-2.5 rounded-lg border border-gray-200 bg-slate-50 text-xs text-gray-700">
                  36 Kelurahan & 7 Kecamatan Kota Dumai (Bansos, Disabilitas, Penduduk, Tenaga Kerja, SD–SMP)
                </div>
              </div>

              <Button
                variant="primary"
                size="md"
                onClick={() => refetch()}
                disabled={isAnalyzing}
                className="w-full text-xs font-bold py-2.5"
              >
                {isAnalyzing ? 'Memproses Analisis...' : 'Proses Analisis'}
              </Button>
            </div>

            {/* RIGHT: Hasil Visualisasi Analitik + 4 Summary Stats */}
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">Hasil Visualisasi Analitik</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {activeQuestion?.judul} • {activeQuestion?.metode}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={Download}
                    onClick={handleExportPNG}
                    disabled={!visualizerData.values.length}
                    className="text-xs"
                  >
                    Export Grafik
                  </Button>
                </div>

                {visualizerData.labels.length > 0 ? (
                  <BarHorizontalChart
                    ref={chartRef}
                    labels={visualizerData.labels}
                    values={visualizerData.values}
                    height={230}
                    label={visualizerData.unitLabel}
                  />
                ) : (
                  <div className="h-[230px] flex items-center justify-center text-xs text-gray-400">
                    Data visualisasi belum tersedia.
                  </div>
                )}
              </div>

              {/* 4 Summary Metric Cards (Sesuai Mockup Figma) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {fourMetrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs"
                  >
                    <p className="text-[11px] font-semibold text-gray-500">{m.label}</p>
                    <p className="text-lg font-extrabold text-[#2663a3] mt-1 font-mono">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5 PERTANYAAN DETAIL — INTERACTIVE TABS RINGKAS */}
          {activeQuestion && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div className="flex flex-wrap gap-1.5">
                  {questions.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setSelectedQuestionId(q.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        q.id === activeQuestion.id
                          ? 'bg-primary text-white border-primary'
                          : 'bg-slate-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {q.id}: {q.id === 'P3' ? 'Klaster AI' : q.metode.split(' ')[0]}
                    </button>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                  {activeQuestion.id === 'P3' ? (
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <Calculator className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  {activeQuestion.jenis}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-900">
                  Pertanyaan: <span className="font-normal text-gray-700">{activeQuestion.pertanyaan}</span>
                </p>
                <div className="p-3.5 rounded-xl bg-[#f3f6fc] border border-blue-100 text-xs text-gray-800 leading-relaxed">
                  <strong>Hasil Ringkas:</strong> {activeQuestion.ringkasan}
                </div>
              </div>

              {/* Compact Question-Specific Table */}
              <div className="overflow-x-auto rounded-lg border border-gray-100">
                {activeQuestion.id === 'P1' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Indikator</th>
                        <th className="px-3 py-2 font-semibold text-right">Spearman ρ</th>
                        <th className="px-3 py-2 font-semibold text-right">Pearson r</th>
                        <th className="px-3 py-2 font-semibold">Arah & Kekuatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(activeQuestion.tabel || []).map((row) => (
                        <tr key={row.kolom}>
                          <td className="px-3 py-2 font-medium text-gray-800">{row.indikator}</td>
                          <td className="px-3 py-2 text-right font-mono">{row.spearman_rho}</td>
                          <td className="px-3 py-2 text-right font-mono">{row.pearson_r}</td>
                          <td className="px-3 py-2">
                            <Badge variant="neutral" size="xs">{row.arah} • {row.kekuatan}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeQuestion.id === 'P2' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Indikator</th>
                        <th className="px-3 py-2 font-semibold text-right">RF Importance (%)</th>
                        <th className="px-3 py-2 font-semibold text-right">Koefisien MLR (Standar)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(activeQuestion.tabel || []).map((row) => (
                        <tr key={row.kolom}>
                          <td className="px-3 py-2 font-medium text-gray-800">{row.indikator}</td>
                          <td className="px-3 py-2 text-right font-mono">{row.importance_persen}%</td>
                          <td className="px-3 py-2 text-right font-mono">{row.koefisien_mlr_standar}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeQuestion.id === 'P3' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Cluster</th>
                        <th className="px-3 py-2 font-semibold text-right">Kelurahan</th>
                        <th className="px-3 py-2 font-semibold text-right">Rata2 Penduduk</th>
                        <th className="px-3 py-2 font-semibold text-right">PBI-JK /1000</th>
                        <th className="px-3 py-2 font-semibold text-right">PKH /1000</th>
                        <th className="px-3 py-2 font-semibold text-right">Sembako /1000</th>
                        <th className="px-3 py-2 font-semibold text-right">Disabilitas /1000</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(activeQuestion.tabel || []).map((row) => (
                        <tr key={row.cluster}>
                          <td className="px-3 py-2">
                            <Badge variant={row.cluster === 'C1' ? 'info' : 'success'} size="xs">
                              {row.cluster}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {row.jumlah_kelurahan} ({row.persentase}%)
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {formatValue(row.rata_rata?.jumlah_penduduk?.nilai)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {formatValue(row.rata_rata?.bansos_pbi_jk?.nilai)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {formatValue(row.rata_rata?.bansos_pkh?.nilai)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {formatValue(row.rata_rata?.bansos_sembako?.nilai)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {formatValue(row.rata_rata?.disabilitas_grand_total?.nilai)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeQuestion.id === 'P4' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Peringkat</th>
                        <th className="px-3 py-2 font-semibold">Kecamatan</th>
                        <th className="px-3 py-2 font-semibold text-right">Skor WSM</th>
                        <th className="px-3 py-2 font-semibold text-right">Rasio Bansos</th>
                        <th className="px-3 py-2 font-semibold text-right">Belum Bekerja</th>
                        <th className="px-3 py-2 font-semibold text-right">Rusak SD–SMP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(activeQuestion.tabel || []).map((row) => (
                        <tr key={row.nama_kecamatan}>
                          <td className="px-3 py-2 font-mono font-bold">#{row.peringkat}</td>
                          <td className="px-3 py-2 font-medium text-gray-800">{row.nama_kecamatan}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-primary">{row.skor_wsm}</td>
                          <td className="px-3 py-2 text-right font-mono">{row.rasio_bansos}%</td>
                          <td className="px-3 py-2 text-right font-mono">{row.belum_bekerja_persen}%</td>
                          <td className="px-3 py-2 text-right font-mono">{row.kerusakan_sd_smp_persen}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeQuestion.id === 'P5' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Kelurahan</th>
                        <th className="px-3 py-2 font-semibold">Kecamatan</th>
                        <th className="px-3 py-2 font-semibold">Indikator Terdeteksi</th>
                        <th className="px-3 py-2 font-semibold text-right">Jumlah Flag</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(activeQuestion.tabel || []).map((row) => (
                        <tr key={row.kode_wilayah}>
                          <td className="px-3 py-2 font-medium text-gray-800">{row.nama_sumber}</td>
                          <td className="px-3 py-2 text-gray-600">{row.kecamatan_induk}</td>
                          <td className="px-3 py-2 text-amber-700 font-medium">{row.indikator_terdeteksi}</td>
                          <td className="px-3 py-2 text-right font-mono">{row.jumlah_kondisi_terdeteksi}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200/80 rounded-lg px-3 py-2">
                <strong>Batasan Interpretasi:</strong> {activeQuestion.catatan}
              </p>
            </div>
          )}

          {/* COLLAPSIBLE DETAILED TABLES (Permudah tampilan utama) */}
          <div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowFullTables((prev) => !prev)}
              rightIcon={showFullTables ? ChevronUp : ChevronDown}
              className="text-xs"
            >
              {showFullTables
                ? 'Sembunyikan Tabel Lengkap (36 Kelurahan & Deskriptif)'
                : 'Lihat Tabel Lengkap (36 Kelurahan & Statistik Deskriptif)'}
            </Button>

            {showFullTables && (
              <div className="space-y-5 mt-4">
                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-gray-900">
                      Hasil Clustering K-Means (36 Kelurahan)
                    </h3>
                    <Badge variant="info">{clusters.length} Kelurahan</Badge>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">No.</th>
                          <th className="px-4 py-2.5 font-semibold">Kelurahan</th>
                          <th className="px-4 py-2.5 font-semibold">Kecamatan</th>
                          <th className="px-4 py-2.5 font-semibold">Kode Wilayah</th>
                          <th className="px-4 py-2.5 font-semibold">Cluster</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {clusters.map((item, idx) => (
                          <tr key={item.kode_wilayah || idx} className="hover:bg-gray-50">
                            <td className="px-4 py-2 text-gray-500">{idx + 1}</td>
                            <td className="px-4 py-2 font-medium text-gray-800">{item.nama_sumber}</td>
                            <td className="px-4 py-2 text-gray-600">{item.kecamatan_induk}</td>
                            <td className="px-4 py-2 font-mono text-gray-600">{item.kode_wilayah}</td>
                            <td className="px-4 py-2">
                              <Badge variant={item.cluster_d_k2 === 'C1' ? 'info' : 'success'} size="xs">
                                {item.cluster_d_k2}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                  <div className="p-4 border-b border-gray-100">
                    <h3 className="text-sm font-bold text-gray-900">Statistik Deskriptif (36 Kelurahan)</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Indikator</th>
                          <th className="px-4 py-2.5 font-semibold">Mean</th>
                          <th className="px-4 py-2.5 font-semibold">Median</th>
                          <th className="px-4 py-2.5 font-semibold">Min</th>
                          <th className="px-4 py-2.5 font-semibold">Maks</th>
                          <th className="px-4 py-2.5 font-semibold">Std. Deviasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {statistics.map((item, idx) => (
                          <tr key={item.indikator || idx} className="hover:bg-gray-50">
                            <td className="px-4 py-2 font-medium text-gray-800">
                              {indicatorLabels[item.indikator] || item.indikator}
                            </td>
                            <td className="px-4 py-2 font-mono">{formatValue(item.mean)}</td>
                            <td className="px-4 py-2 font-mono">{formatValue(item.median)}</td>
                            <td className="px-4 py-2 font-mono">{formatValue(item.min)}</td>
                            <td className="px-4 py-2 font-mono">{formatValue(item.max)}</td>
                            <td className="px-4 py-2 font-mono">{formatValue(item.std)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {outlier?.kelurahan_tinjau?.length > 0 && (
                  <p className="text-xs text-gray-500">
                    Outlier terdeteksi: {outlier.kelurahan_tinjau.map((k) => k.nama_sumber).join(', ')}.
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
