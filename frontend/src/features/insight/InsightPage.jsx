import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Lightbulb, RefreshCw, Download } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'
import { insightsApi } from '@/api/insights'
import { InsightKPIs } from './InsightKPIs'
import { InsightSintesisCard } from './InsightSintesisCard'
import { InsightTrendsChart } from './InsightTrendsChart'
import { InsightSectorBreakdown } from './InsightSectorBreakdown'

export function InsightPage() {
  const { addToast } = useUIStore()
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori')
  const [selectedYear, setSelectedYear] = useState('2025')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  // Query insights from API
  const { data: insightsData, refetch } = useQuery({
    queryKey: ['insights', selectedCategory, selectedYear],
    queryFn: () => insightsApi.getInsights({ kategori: selectedCategory, tahun: selectedYear }),
  })

  // Refresh handler with guaranteed visible animation duration
  const handleRefresh = async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    const startTime = Date.now()
    try {
      await refetch()
      const elapsed = Date.now() - startTime
      if (elapsed < 650) {
        await new Promise((resolve) => setTimeout(resolve, 650 - elapsed))
      }
      addToast({
        type: 'success',
        title: 'Insight Berhasil Disegarkan',
        message: 'Temuan strategis dan indikator kebijakan telah diperbarui.',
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

  // Export summary report
  const handleExportSummary = () => {
    setIsExporting(true)
    setTimeout(() => {
      const summaryText = `
RINGKASAN EKSEKUTIF INSIGHT SEKTORAL KOTA DUMAI (${selectedYear})
--------------------------------------------------
Kategori: ${selectedCategory}
Tanggal Unduh: ${new Date().toLocaleDateString('id-ID')}

1. KONSENTRASI WILAYAH KRITIS:
   - Dumai Barat (13,6% miskin, 7.120 jiwa) & Dumai Timur (11,4% miskin, 5.480 jiwa)
   - 36,8% kemiskinan kota terpusat di kedua kecamatan ini.

2. RASIO KEMAJUAN & TREN:
   - Penurunan rata-rata: -1,8% YoY (Melampaui rata-rata Riau -1,4%)
   - Realisasi 2025: 10,4% vs Target RPJMD 10,2%

3. REKOMENDASI INTERVENSI AI:
   - Alokasi bansos mikro terarah ke Kelurahan Bagan Keladi & Purnama.
   - Program padat karya maritim bersama asosiasi kepelabuhanan.
   - Bridging data berkala melalui portal SIDATIN Bappeda.

Dokumen ini dihasilkan secara otomatis oleh SI TUAH - Diskominfo Kota Dumai.
      `.trim()

      const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `Ringkasan_Insight_Dumai_${selectedYear}.txt`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      setIsExporting(false)
      addToast({
        type: 'success',
        title: 'Ekspor Berhasil',
        message: `Ringkasan insight eksekutif tahun ${selectedYear} berhasil diunduh.`,
      })
    }, 400)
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
            Ringkasan analitik dan sintesis kebijakan sektoral Kota Dumai
          </p>
        </div>

        {/* Filter Controls & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Sektor Filter */}
          <div className="relative">
            <select
              aria-label="Filter Kategori Sektor"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-8 text-xs font-medium border border-gray-300 rounded-lg px-2.5 bg-white text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
            >
              <option value="Semua Kategori">Semua Kategori</option>
              <option value="Kemiskinan">Kemiskinan</option>
              <option value="Ketenagakerjaan">Ketenagakerjaan</option>
              <option value="Pendidikan">Pendidikan</option>
              <option value="Infrastruktur">Infrastruktur</option>
            </select>
          </div>

          {/* Tahun Filter */}
          <div className="relative">
            <select
              aria-label="Filter Tahun Insight"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="h-8 text-xs font-medium font-mono border border-gray-300 rounded-lg px-2.5 bg-white text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
            >
              <option value="2025">Tahun 2025</option>
              <option value="2024">Tahun 2024</option>
              <option value="2023">Tahun 2023</option>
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
            className="text-xs transition-all duration-200 active:scale-95 shadow-2xs"
          >
            Ekspor Insight
          </Button>
        </div>
      </div>

      {/* 2. 4 Executive KPI Cards */}
      <InsightKPIs kpis={insightsData?.kpis} />

      {/* 3. AI Executive Narrative & Tactical Action Card */}
      <InsightSintesisCard sintesis={insightsData?.sintesisKebijakan} />

      {/* 4. 5-Year Historical Poverty Trend Chart & Breakdown */}
      <InsightTrendsChart trenTahunan={insightsData?.trenTahunan} />

      {/* 5. Sector Breakdown & Assigned OPD Cards */}
      <InsightSectorBreakdown temuanSektor={insightsData?.temuanSektor} />
    </div>
  )
}
