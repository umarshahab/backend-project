import React, { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Download, MapPin, AlertTriangle } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/ErrorState'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'
import { insightsApi } from '@/api/insights'
import { InsightKPIs } from './InsightKPIs'
import { InsightSintesisCard } from './InsightSintesisCard'
import { InsightTrendsChart } from './InsightTrendsChart'
import { InsightSectorBreakdown } from './InsightSectorBreakdown'

const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID')

export function InsightPage() {
  const queryClient = useQueryClient()
  const { addToast } = useUIStore()
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori')
  const [clusterFilter, setClusterFilter] = useState('SEMUA')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  // Query insights from real backend API (connected to ML model & Supabase DB)
  const {
    data: insightsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['insights', selectedCategory],
    queryFn: () => insightsApi.getInsights({ kategori: selectedCategory }),
    retry: false,
    refetchOnWindowFocus: false,
  })

  const filteredKelurahan = useMemo(() => {
    const list = insightsData?.daftar_kelurahan || []
    if (clusterFilter === 'OUTLIER') {
      return list.filter((item) => item.is_outlier)
    }
    if (clusterFilter === 'C1' || clusterFilter === 'C2') {
      return list.filter((item) => item.cluster === clusterFilter)
    }
    return list
  }, [insightsData, clusterFilter])

  // Refresh handler bypassing backend short-TTL cache
  const handleRefresh = async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    const startTime = Date.now()
    try {
      const fresh = await insightsApi.getInsights({
        kategori: selectedCategory,
        refresh: 1,
      })
      queryClient.setQueryData(['insights', selectedCategory], fresh)

      const elapsed = Date.now() - startTime
      if (elapsed < 650) {
        await new Promise((resolve) => setTimeout(resolve, 650 - elapsed))
      }
      addToast({
        type: 'success',
        title: 'Insight Berhasil Disegarkan',
        message: 'Temuan model ML dan data database terbaru telah dimuat.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Menyegarkan',
        message: 'Terjadi kendala saat memperbarui data insight sektoral.',
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Export real summary report from model & database output
  const handleExportSummary = () => {
    if (!insightsData) return
    setIsExporting(true)
    setTimeout(() => {
      const c1 = insightsData?.distribusi_cluster?.C1 || {}
      const c2 = insightsData?.distribusi_cluster?.C2 || {}
      const outlier = insightsData?.ringkasan_outlier || {}
      const sd = insightsData?.ringkasan_sektoral?.pendidikan_sd || {}
      const pend = insightsData?.ringkasan_sektoral?.kependudukan || {}
      const findings = insightsData?.temuanSektor || []

      const summaryText = [
        'RINGKASAN EKSEKUTIF INSIGHT ANALITIK KOTA DUMAI',
        '--------------------------------------------------',
        `Kategori Filter: ${selectedCategory}`,
        `Model ML: ${insightsData.model || '-'} (${insightsData.status_model || '-'})`,
        `Tanggal Unduh: ${new Date().toLocaleDateString('id-ID')}`,
        '',
        '1. DISTRIBUSI KLASTER K-MEANS (36 KELURAHAN):',
        `   - Cluster C1: ${c1.jumlah ?? 0} kelurahan (${c1.persentase ?? 0}%)`,
        `   - Cluster C2: ${c2.jumlah ?? 0} kelurahan (${c2.persentase ?? 0}%)`,
        '',
        '2. DETEKSI OUTLIER STATISTIK (IQR 1,5 & MAD 3,5):',
        `   - Total kelurahan terdeteksi: ${outlier.jumlah_kelurahan ?? 0} (${outlier.jumlah_flag ?? 0} flag)`,
        ...(outlier.daftar_kelurahan || []).map(
          (o) => `   - ${o.nama_kelurahan} (${o.kecamatan}, ${o.cluster}): ${o.indikator_terdeteksi}`
        ),
        '',
        '3. RINGKASAN SEKTORAL DATABASE:',
        sd.tersedia
          ? `   - Kerusakan Ruang Kelas SD Kota: ${sd.persen_rusak_kota}% (${sd.total_ruang_rusak}/${sd.total_ruang_kelas} ruang)`
          : '   - Data pendidikan SD belum tersedia.',
        pend.tersedia
          ? `   - Pertumbuhan Penduduk (${pend.periode_awal} -> ${pend.periode_akhir}): ${pend.total_202302} -> ${pend.total_202401} (${pend.perubahan_persen}%)`
          : '   - Data pertumbuhan penduduk belum tersedia.',
        '',
        '4. TEMUAN SEKTOR:',
        ...findings.map(
          (f, idx) => `   ${idx + 1}. [${f.kategori}] ${f.judul} — ${f.deskripsi} (OPD: ${f.opd})`
        ),
        '',
        `Catatan: ${insightsData.catatan || ''}`,
        'Dokumen ini dihasilkan oleh SI TUAH - Diskominfo Kota Dumai.',
      ].join('\n')

      const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'Ringkasan_Insight_Dumai.txt'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      setIsExporting(false)
      addToast({
        type: 'success',
        title: 'Ekspor Berhasil',
        message: 'Ringkasan insight dari model dan database berhasil diunduh.',
      })
    }, 250)
  }

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-gray-900 tracking-tight">
              Analisis Laporan & Insight Sektoral
            </h1>
            <Badge variant="neutral" size="xs">Semua Role</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Ringkasan analitik terintegrasi dari model K-Means dan database sektoral Kota Dumai
          </p>
        </div>

        {/* Filter Controls & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Filter Kategori Sektor"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-8 text-xs font-medium border border-gray-300 rounded-lg px-2.5 bg-white text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
            >
              <option value="Semua Kategori">Semua Kategori</option>
              <option value="Sosial">Sosial (Bansos & Disabilitas)</option>
              <option value="Pendidikan">Pendidikan (Sarana SD)</option>
              <option value="Kesehatan">Kesehatan</option>
              <option value="Kependudukan">Kependudukan</option>
            </select>
          </div>

          <div className="relative">
            <select
              aria-label="Filter Klaster Kelurahan"
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              className="h-8 text-xs font-medium border border-gray-300 rounded-lg px-2.5 bg-white text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
            >
              <option value="SEMUA">Semua Kelurahan (36)</option>
              <option value="C1">Cluster C1</option>
              <option value="C2">Cluster C2</option>
              <option value="OUTLIER">Hanya Outlier</option>
            </select>
          </div>

          {/* Refresh Button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="group text-xs transition-all duration-200 active:scale-95 hover:border-gray-400 hover:bg-gray-50 cursor-pointer shadow-2xs"
            title="Segarkan data insight"
          >
            <RefreshCw
              className={cn(
                'w-3.5 h-3.5 text-gray-500 transition-transform duration-500',
                isRefreshing
                  ? 'animate-spin text-primary'
                  : 'group-hover:rotate-180 text-gray-600'
              )}
            />
            <span>{isRefreshing ? 'Menyegarkan...' : 'Segarkan'}</span>
          </Button>

          {/* Export Button */}
          <Button
            variant="primary"
            size="sm"
            leftIcon={Download}
            onClick={handleExportSummary}
            loading={isExporting}
            disabled={!insightsData}
            className="text-xs transition-all duration-200 active:scale-95 shadow-2xs"
          >
            Ekspor Insight
          </Button>
        </div>
      </div>

      {isError ? (
        <Card className="p-6">
          <ErrorState
            message={
              error?.response?.data?.message ||
              'Gagal mengambil insight dari server backend dan database.'
            }
            onRetry={() => refetch()}
          />
        </Card>
      ) : isLoading && !insightsData ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <RefreshCw className="w-7 h-7 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm font-semibold text-gray-700">
            Menjalankan model K-Means & memuat data database...
          </p>
        </div>
      ) : (
        <>
          {/* 2. 4 Executive KPI Cards */}
          <InsightKPIs kpis={insightsData?.kpis} />

          {/* 3. Model & Database Executive Synthesis Card */}
          <InsightSintesisCard sintesis={insightsData?.sintesisKebijakan} />

          {/* 4. Cluster Comparison & Education SD Gap Visualizer */}
          <InsightTrendsChart
            perbandinganIndikator={insightsData?.perbandingan_indikator}
            pendidikanSd={insightsData?.ringkasan_sektoral?.pendidikan_sd}
            kependudukan={insightsData?.ringkasan_sektoral?.kependudukan}
          />

          {/* 5. Sector Breakdown & Assigned OPD Cards */}
          <InsightSectorBreakdown temuanSektor={insightsData?.temuanSektor} />

          {/* 6. Daftar Kelurahan per Klaster & Outlier dari Model + Database */}
          <Card className="border border-gray-200/90 rounded-xl bg-white shadow-soft">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900">
                      Profil Kelurahan Hasil Klastering & Deteksi Outlier
                    </h2>
                    <p className="text-xs text-gray-500">
                      Menampilkan {filteredKelurahan.length} dari {insightsData?.jumlah_kelurahan || 0} kelurahan
                    </p>
                  </div>
                </div>
                {insightsData?.catatan && (
                  <Badge variant="neutral" size="xs">
                    {insightsData.model || 'D_RESIDUAL_PENDUDUK'}
                  </Badge>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-2xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-2 pr-3">Kelurahan</th>
                      <th className="py-2 pr-3">Kecamatan</th>
                      <th className="py-2 pr-3">Klaster</th>
                      <th className="py-2 pr-3 text-right">Penduduk</th>
                      <th className="py-2 pr-3 text-right">PBI-JK</th>
                      <th className="py-2 pr-3 text-right">PKH</th>
                      <th className="py-2 pr-3 text-right">Sembako</th>
                      <th className="py-2 pr-3 text-right">Disabilitas</th>
                      <th className="py-2">Outlier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredKelurahan.map((row) => (
                      <tr key={row.kode_wilayah} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2 pr-3 font-medium text-gray-900">
                          {row.nama_kelurahan}
                        </td>
                        <td className="py-2 pr-3 text-gray-600">{row.kecamatan}</td>
                        <td className="py-2 pr-3">
                          <Badge variant={row.cluster === 'C1' ? 'info' : 'success'} size="xs">
                            {row.cluster}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 text-right font-mono text-gray-700">
                          {formatNumber(row.indikator?.penduduk_jumlah_penduduk)}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono text-gray-700">
                          {formatNumber(row.indikator?.bansos_pbi_jk)}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono text-gray-700">
                          {formatNumber(row.indikator?.bansos_pkh)}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono text-gray-700">
                          {formatNumber(row.indikator?.bansos_sembako)}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono text-gray-700">
                          {formatNumber(row.indikator?.disabilitas_grand_total)}
                        </td>
                        <td className="py-2">
                          {row.is_outlier ? (
                            <span className="inline-flex items-center gap-1 text-2xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3" />
                              {row.indikator_outlier}
                            </span>
                          ) : (
                            <span className="text-2xs text-gray-400">Normal</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {insightsData?.catatan && (
                <p className="text-2xs text-gray-500 pt-2 border-t border-gray-100">
                  {insightsData.catatan}
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
