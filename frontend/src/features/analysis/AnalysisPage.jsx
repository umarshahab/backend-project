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

  const [selectedQuestionId, setSelectedQuestionId] = useState('P1')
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
  const questions = useMemo(
    () => data?.enam_pertanyaan || data?.lima_pertanyaan || [],
    [data?.enam_pertanyaan, data?.lima_pertanyaan]
  )

  const activeQuestion = useMemo(
    () => questions.find((q) => q.id === selectedQuestionId) || questions[0] || null,
    [questions, selectedQuestionId]
  )

  const visualizerData = useMemo(() => {
    if (!activeQuestion) {
      return { labels: [], values: [], unitLabel: 'Nilai', unit: '', units: null }
    }

    if (activeQuestion.id === 'P1') {
      const rows = activeQuestion.tabel || []
      const unitMap = { jiwa: 'Jiwa', '%': '%', bayi: 'Bayi' }
      return {
        labels: rows.map((r) => r.indikator),
        values: rows.map((r) => Number(r.mean || 0)),
        unitLabel: 'Nilai Rata-rata',
        unit: '',
        units: rows.map((r) => unitMap[r.satuan] || r.satuan || ''),
      }
    }
    if (activeQuestion.id === 'P2') {
      const rows = activeQuestion.tabel || []
      return {
        labels: rows.map((r) => r.indikator),
        values: rows.map((r) => Math.abs(Number(r.spearman_rho || 0))),
        unitLabel: '|Spearman ρ|',
        unit: '(Koefisien ρ)',
        units: null,
      }
    }
    if (activeQuestion.id === 'P3') {
      const dist = summary?.distribusi_cluster || {}
      return {
        labels: Object.keys(dist).map((c) => `Cluster ${c}`),
        values: Object.values(dist).map((v) => Number(v || 0)),
        unitLabel: 'Jumlah Kelurahan',
        unit: 'Kelurahan',
        units: null,
      }
    }
    if (activeQuestion.id === 'P4') {
      const kelOut = activeQuestion.kelurahan_outlier || []
      return {
        labels: kelOut.map((r) => r.nama_sumber || r.nama_kelurahan || '-'),
        values: kelOut.map((r) => Number(r.jumlah_kondisi_terdeteksi || 0)),
        unitLabel: 'Flag Outlier',
        unit: 'Flag',
        units: null,
      }
    }
    if (activeQuestion.id === 'P5') {
      const kecRows = activeQuestion.kecamatan_list || []
      return {
        labels: kecRows.map((r) => r.nama_kecamatan),
        values: kecRows.map((r) => Number(r.jumlah_sinyal || 0)),
        unitLabel: 'Sinyal Kesenjangan Gap',
        unit: 'Sinyal',
        units: null,
      }
    }
    const rows = activeQuestion.tabel || []
    const sectorCounts = {}
    rows.forEach((r) => {
      const key = r.sektor || 'Lainnya'
      sectorCounts[key] = (sectorCounts[key] || 0) + 1
    })
    return {
      labels: Object.keys(sectorCounts),
      values: Object.values(sectorCounts),
      unitLabel: 'Jumlah Rekomendasi',
      unit: 'Rekomendasi',
      units: null,
    }
  }, [activeQuestion, summary])

  const fourMetrics = useMemo(() => {
    if (!data?.success) return []
    const dist = summary?.distribusi_cluster || {}
    let card4Label = 'Cakupan Kecamatan'
    let card4Value = formatValue(summary.jumlah_kecamatan ?? 7)

    if (activeQuestion?.id === 'P2') {
      card4Label = 'Signifikan (BH p<0,05)'
      card4Value = `${activeQuestion?.jumlah_signifikan_bh ?? 0} Uji`
    } else if (activeQuestion?.id === 'P5') {
      card4Label = 'Sinyal Kesenjangan'
      card4Value = `${activeQuestion?.total_sinyal_gap ?? 0} Sinyal`
    } else if (activeQuestion?.id === 'P6') {
      card4Label = 'Rekomendasi Engine'
      card4Value = `${activeQuestion?.jumlah_rekomendasi ?? 0} Usulan`
    }

    return [
      { label: 'Kelurahan Dianalisis', value: formatValue(summary.jumlah_kelurahan ?? 0) },
      { label: 'Klaster C1 / C2 (AI)', value: `${dist.C1 ?? 0} / ${dist.C2 ?? 0}` },
      { label: 'Outlier (IQR/MAD)', value: `${summary.jumlah_kelurahan_outlier ?? 0} Kel` },
      { label: card4Label, value: card4Value },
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
                  Pilih Fokus (6 Pertanyaan Penelitian)
                </label>
                <select
                  id="select-question"
                  value={selectedQuestionId}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="P1">1. Integrasi Data & Statistik Deskriptif</option>
                  <option value="P2">2. Hubungan Statistik (Pearson & Spearman + BH/Holm)</option>
                  <option value="P3">3. Pengelompokan Kelurahan (K-Means AI)</option>
                  <option value="P4">4. Deteksi Outlier (IQR & Modified Z-Score)</option>
                  <option value="P5">5. Kesenjangan Kecamatan (Gap & Screening)</option>
                  <option value="P6">6. Otomasi Insight, Rekomendasi & Kesimpulan</option>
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
                    unit={visualizerData.unit}
                    units={visualizerData.units}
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

          {/* 6 PERTANYAAN PENELITIAN — INTERACTIVE TABS RINGKAS */}
          {activeQuestion && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div className="flex flex-wrap gap-1.5">
                  {questions.map((q) => {
                    const tabLabels = {
                      P1: 'P1: Deskriptif',
                      P2: 'P2: Korelasi',
                      P3: 'P3: Klaster AI',
                      P4: 'P4: Outlier',
                      P5: 'P5: Gap & Screening',
                      P6: 'P6: Engine Rekomendasi',
                    }
                    return (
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
                        {tabLabels[q.id] || q.id}
                      </button>
                    )
                  })}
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
                {['P1', 'P2', 'P3', 'P4', 'P5'].includes(activeQuestion.id) && (() => {
                  const kecColumns = (activeQuestion.kecamatan_list || []).map((k) =>
                    typeof k === 'string' ? k : k.nama_kecamatan
                  )

                  const renderMatrixCell = (row, rawVal) => {
                    if (rawVal === null || rawVal === undefined || rawVal === '') return '-'
                    if (row.satuan === 'status') {
                      const isAlert =
                        rawVal === 'GAP_DAN_OUTLIER_TERAMATI' ||
                        rawVal === 'HANYA_GAP_TERAMATI'
                      return (
                        <Badge variant={isAlert ? 'warning' : 'neutral'} size="xs">
                          {rawVal}
                        </Badge>
                      )
                    }
                    if (row.satuan === 'cluster') {
                      return (
                        <Badge
                          variant={rawVal === 'C1' ? 'info' : rawVal === 'C2' ? 'success' : 'neutral'}
                          size="xs"
                        >
                          {rawVal}
                        </Badge>
                      )
                    }
                    if (row.satuan === 'text') {
                      return <span className="text-[11px] text-amber-800">{String(rawVal)}</span>
                    }
                    if (rawVal === '-') return '-'
                    const numVal = Number(rawVal)
                    if (!Number.isFinite(numVal)) return String(rawVal)
                    if (row.satuan === 'corr') return numVal.toFixed(3)
                    if (row.satuan === 'pp' && numVal > 0) return `+${formatValue(numVal)}`
                    return formatValue(numVal)
                  }

                  return (
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-3 py-2 font-semibold whitespace-nowrap">Indikator</th>
                          <th className="px-3 py-2 font-semibold text-right whitespace-nowrap">Kota Dumai</th>
                          {kecColumns.map((kec) => (
                            <th key={kec} className="px-3 py-2 font-semibold text-right whitespace-nowrap">
                              {kec}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {(activeQuestion.tabel || []).map((row, rIdx) => (
                          <tr key={row.kode || row.kolom || rIdx}>
                            <td className="px-3 py-2 font-medium text-gray-800 whitespace-nowrap">
                              {row.indikator}
                            </td>
                            <td
                              className="px-3 py-2 text-right font-mono text-gray-700 whitespace-nowrap"
                              title={
                                row.satuan === 'corr'
                                  ? `Pearson r: ${row.pearson_r} | p-BH: ${row.spearman_p_bh} | p-Holm: ${row.spearman_p_holm}`
                                  : undefined
                              }
                            >
                              {renderMatrixCell(row, row.kota)}
                            </td>
                            {kecColumns.map((kec) => {
                              const val = row.nilai_kecamatan?.[kec]
                              const numVal = Number(val)
                              const highlightGap = row.satuan === 'pp' && Number.isFinite(numVal) && numVal > 0
                              return (
                                <td
                                  key={kec}
                                  className={`px-3 py-2 text-right font-mono ${
                                    row.satuan === 'text' ? 'min-w-[140px]' : 'whitespace-nowrap'
                                  } ${highlightGap ? 'text-amber-700 font-semibold' : 'text-gray-700'}`}
                                >
                                  {renderMatrixCell(row, val)}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                })()}

                {activeQuestion.id === 'P6' && (
                  <div className="space-y-4">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-3 py-2 font-semibold">ID</th>
                          <th className="px-3 py-2 font-semibold">Wilayah</th>
                          <th className="px-3 py-2 font-semibold">Sektor</th>
                          <th className="px-3 py-2 font-semibold">Temuan / Insight</th>
                          <th className="px-3 py-2 font-semibold">Usulan Rekomendasi</th>
                          <th className="px-3 py-2 font-semibold">Rule</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {(activeQuestion.tabel || []).map((row) => (
                          <tr key={row.id_temuan}>
                            <td className="px-3 py-2 font-mono font-semibold">{row.id_temuan}</td>
                            <td className="px-3 py-2 font-medium text-gray-800">{row.wilayah}</td>
                            <td className="px-3 py-2 text-gray-600">{row.sektor}</td>
                            <td className="px-3 py-2 text-gray-700">{row.hasil_temuan}</td>
                            <td className="px-3 py-2 text-gray-700">{row.rekomendasi_kegiatan}</td>
                            <td className="px-3 py-2">
                              <Badge variant="neutral" size="xs">{row.dasar_rule}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {(activeQuestion.kesimpulan_sections || []).length > 0 && (
                      <div className="p-3.5 bg-slate-50 border-t border-gray-100 space-y-1.5">
                        <p className="text-xs font-bold text-gray-900">Kesimpulan Otomatis:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {activeQuestion.kesimpulan_sections.map((sec) => (
                            <div key={sec.bagian} className="rounded-lg bg-white border border-gray-200 p-2.5">
                              <span className="font-semibold text-gray-900">{sec.bagian}: </span>
                              <span className="text-gray-700">{sec.kesimpulan}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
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
