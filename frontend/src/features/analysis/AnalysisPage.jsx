
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart2,
  RefreshCw,
  AlertCircle,
  Database,
} from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

import { analysisApi } from '@/api/analysis'

import { AnalysisConfigForm } from './AnalysisConfigForm'
import { AnalysisStatsCards } from './AnalysisStatsCards'
import { AnalysisVisualizer } from './AnalysisVisualizer'
import { AnalysisNarrativeCard } from './AnalysisNarrativeCard'

const numberFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
})

const formatValue = (value) => {
  if (value === null || value === undefined) return '-'

  const number = Number(value)

  return Number.isFinite(number)
    ? numberFormat.format(number)
    : String(value)
}

const indicatorLabels = {
  bansos_pbi_jk: 'Bantuan PBI-JK',
  bansos_pkh: 'Bantuan PKH',
  bansos_sembako: 'Bantuan Sembako',
  disabilitas_grand_total: 'Jumlah Disabilitas',
  penduduk_jumlah_penduduk: 'Jumlah Penduduk',
}

export function AnalysisPage() {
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

  const summary = data?.ringkasan
  const clusters = data?.hasil_cluster || []
  const statistics = data?.statistik_deskriptif || []
  const outlier = data?.outlier || {}
  const notes = data?.catatan || []
  const warnings = data?.peringatan || []

  const distribution = summary?.distribusi_cluster || {}

  const chartData = {
    labels: Object.keys(distribution).map(
      (cluster) => `Cluster ${cluster}`
    ),
    values: Object.values(distribution).map(
      (value) => Number(value)
    ),
  }

  const errorMessage =
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    'Terjadi kesalahan ketika mengambil data analisis.'

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0 shadow-2xs">
              <BarChart2 className="w-4 h-4" />
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Analisis Data Sektoral
            </h1>

            <Badge variant="info" size="xs">
              SITUAH
            </Badge>
          </div>

          <p className="text-xs text-gray-500 mt-1">
            Analisis pola data wilayah Kota Dumai menggunakan
            model machine learning.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            disabled={isAnalyzing}
            className="text-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 mr-1.5 ${
                isAnalyzing ? 'animate-spin' : ''
              }`}
            />

            {isAnalyzing ? 'Memuat...' : 'Muat Ulang'}
          </Button>
        </div>
      </div>

      {/* MODEL INFORMATION */}
      <AnalysisConfigForm
        onRunAnalysis={() => refetch()}
        isAnalyzing={isAnalyzing}
      />

      {/* LOADING */}
      {isLoading && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <RefreshCw className="w-7 h-7 animate-spin text-primary mx-auto mb-3" />

          <p className="text-sm font-semibold text-gray-700">
            Mengambil hasil analisis...
          </p>

          <p className="text-xs text-gray-500 mt-1">
            Menghubungkan frontend dengan backend SITUAH.
          </p>
        </div>
      )}

      {/* ERROR */}
      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />

            <div className="flex-1">
              <h3 className="text-sm font-bold text-red-800">
                Gagal Memuat Analisis
              </h3>

              <p className="text-xs text-red-700 mt-1">
                {errorMessage}
              </p>

              {error?.response?.status === 403 && (
                <p className="text-xs text-red-700 mt-2">
                  Sesi autentikasi belum terbaca. Silakan login
                  kembali melalui aplikasi SITUAH.
                </p>
              )}

              <Button
                variant="secondary"
                size="sm"
                onClick={() => refetch()}
                className="mt-3 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Coba Lagi
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ANALYSIS RESULT */}
      {data?.success && (
        <>
          {/* MODEL STATUS */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-gray-500" />

              <span className="text-xs text-gray-600">
                Model:
                <strong className="text-gray-800 ml-1">
                  {data.model || 'Tidak tersedia'}
                </strong>
              </span>
            </div>

            <Badge variant="warning">
              {data.status_analisis || 'Belum divalidasi'}
            </Badge>
          </div>

          {/* STATISTICS */}
          <AnalysisStatsCards summary={summary} />

          {/* DISTRIBUSI CLUSTER */}
          <div className="w-full">
            <AnalysisVisualizer
              chartData={chartData}
              method="K-Means D-Residual K2"
            />
          </div>

          {/* INTERPRETASI HASIL ANALISIS */}
          <div className="w-full">
            <AnalysisNarrativeCard
              outlier={outlier}
              notes={notes}
              warnings={warnings}
            />
          </div>

          {/* CLUSTER TABLE */}
          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Hasil Clustering Kelurahan
                </h3>

                <p className="text-xs text-gray-500 mt-1">
                  Hasil pengelompokan seluruh wilayah berdasarkan
                  model K-Means.
                </p>
              </div>

              <Badge variant="info">
                {clusters.length} Observasi
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">No.</th>
                    <th className="px-4 py-3 font-semibold">Nama Kelurahan</th>
                    <th className="px-4 py-3 font-semibold">Kecamatan</th>
                    <th className="px-4 py-3 font-semibold">Kode Wilayah</th>
                    <th className="px-4 py-3 font-semibold">Cluster</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {clusters.map((item, index) => (
                    <tr
                      key={item.kode_wilayah || index}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-3 text-gray-500">
                        {index + 1}
                      </td>

                      <td className="px-4 py-3 font-medium text-gray-800">
                        {item.nama_sumber || '-'}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {item.kecamatan_induk || '-'}
                      </td>

                      <td className="px-4 py-3 text-gray-600 font-mono">
                        {item.kode_wilayah || '-'}
                      </td>

                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            item.cluster_d_k2 === 'C1'
                              ? 'info'
                              : 'success'
                          }
                        >
                          {item.cluster_d_k2 || '-'}
                        </Badge>
                      </td>
                    </tr>
                  ))}

                  {clusters.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-gray-400"
                      >
                        Belum ada hasil clustering.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* DESCRIPTIVE STATISTICS */}
          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-900">
                Statistik Deskriptif
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Ringkasan statistik indikator pada 36 kelurahan.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Indikator</th>
                    <th className="px-4 py-3 font-semibold">Jumlah</th>
                    <th className="px-4 py-3 font-semibold">Mean</th>
                    <th className="px-4 py-3 font-semibold">Median</th>
                    <th className="px-4 py-3 font-semibold">Minimum</th>
                    <th className="px-4 py-3 font-semibold">Maksimum</th>
                    <th className="px-4 py-3 font-semibold">Std. Deviasi</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {statistics.map((item, index) => (
                    <tr
                      key={item.indikator || index}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {indicatorLabels[item.indikator] ||
                          item.indikator ||
                          '-'}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {formatValue(item.count)}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {formatValue(item.mean)}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {formatValue(item.median)}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {formatValue(item.min)}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {formatValue(item.max)}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {formatValue(item.std)}
                      </td>
                    </tr>
                  ))}

                  {statistics.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-gray-400"
                      >
                        Statistik deskriptif belum tersedia.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* MODEL DISCLAIMER */}
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
            <p className="text-xs font-semibold text-amber-800">
              Catatan penggunaan hasil analisis
            </p>

            <p className="text-xs text-amber-700 mt-1 leading-relaxed">
              Hasil clustering dan deteksi outlier merupakan
              keluaran analitis yang memerlukan pemeriksaan serta
              validasi lebih lanjut. Label cluster belum
              menunjukkan tingkat prioritas kebijakan.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
