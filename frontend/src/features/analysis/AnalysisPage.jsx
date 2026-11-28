import React, { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { BarChart2, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'
import { analysisApi } from '@/api/analysis'
import { AnalysisConfigForm } from './AnalysisConfigForm'
import { AnalysisStatsCards } from './AnalysisStatsCards'
import { AnalysisVisualizer } from './AnalysisVisualizer'
import { AnalysisNarrativeCard } from './AnalysisNarrativeCard'

export function AnalysisPage() {
  const { addToast } = useUIStore()

  const [config, setConfig] = useState({
    category: 'Kemiskinan',
    dataset: 'Data Kemiskinan Dumai 2025',
    variableX: 'Tingkat Partisipasi Angkatan Kerja',
    variableY: 'Persentase Kemiskinan',
    method: 'Korelasi Pearson',
    year: '2025',
  })

  // Fetch available categories, datasets, variables, and methods
  const { data: options } = useQuery({
    queryKey: ['analysisOptions'],
    queryFn: analysisApi.getOptions,
  })

  // Mutation to run computation
  const analysisMutation = useMutation({
    mutationFn: (payload) => analysisApi.runAnalysis(payload),
  })

  // Run initial analysis automatically on mount
  useEffect(() => {
    analysisMutation.mutate(config)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRunAnalysis = async () => {
    try {
      await analysisMutation.mutateAsync(config)
      addToast({
        type: 'success',
        title: 'Perhitungan Selesai',
        message: `Analisis metode ${config.method} untuk ${config.category} berhasil dihitung ulang.`,
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Menghitung',
        message: 'Terjadi kendala saat memproses kalkulasi analitik sektoral.',
      })
    }
  }

  const handleResetConfig = () => {
    const defaultConfig = {
      category: 'Kemiskinan',
      dataset: 'Data Kemiskinan Dumai 2025',
      variableX: 'Tingkat Partisipasi Angkatan Kerja',
      variableY: 'Persentase Kemiskinan',
      method: 'Korelasi Pearson',
      year: '2025',
    }
    setConfig(defaultConfig)
    analysisMutation.mutate(defaultConfig)
  }

  const resultData = analysisMutation.data || {
    chartData: {
      labels: ['Dumai Barat', 'Dumai Timur', 'Dumai Kota', 'Dumai Selatan', 'Bukit Kapur', 'Sungai Sembilan', 'Medang Kampai'],
      values: [7120, 5480, 4110, 3250, 3920, 3670, 2880],
    },
    statistics: {
      mean: '4.347',
      median: '3.920',
      stdDev: '1.492',
      correlation: '0,87',
      rSquared: '0,76',
      rmse: '124,3',
    },
    insights: {
      title: 'Hasil Temuan Analisis: Kemiskinan',
      summary: 'Analisis metode Korelasi Pearson menemukan korelasi linier positif yang sangat kuat antara Tingkat Partisipasi Angkatan Kerja dan Persentase Kemiskinan dengan koefisien r = 0,87 (R² = 0,76).',
      narrative: 'Terdapat disparitas spasial signifikan di mana Dumai Barat (13,6%) dan Dumai Timur (11,4%) menempati kuadran prioritas tertinggi. Intervensi kebijakan terfokus pada perluasan kesempatan kerja formal dan padat karya direkomendasikan untuk menekan disparitas antar-kecamatan.',
      keyDistricts: ['Dumai Barat', 'Dumai Timur'],
      confidence: '95%',
      sampleSize: '7 Kecamatan (Sensus Lengkap)',
    },
  }

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0 shadow-2xs">
              <BarChart2 className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Analisis Data Sektoral
            </h1>
            <Badge variant="info" size="xs">Admin & Operator</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Pilih dataset dan variabel yang ingin dianalisis secara komprehensif menggunakan 10 algoritma analitik
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRunAnalysis}
            disabled={analysisMutation.isPending}
            className="group text-xs transition-all duration-200 active:scale-95 hover:border-gray-400 hover:bg-gray-50 cursor-pointer"
            title="Hitung ulang indikator analitik"
          >
            <RefreshCw
              className={cn(
                'w-3.5 h-3.5 text-gray-500 transition-transform duration-500',
                analysisMutation.isPending
                  ? 'animate-spin text-primary'
                  : 'group-hover:rotate-180 text-gray-600'
              )}
            />
            <span>{analysisMutation.isPending ? 'Menghitung...' : 'Hitung Ulang'}</span>
          </Button>
        </div>
      </div>

      {/* 2. Configuration Form Card */}
      <AnalysisConfigForm
        options={options}
        config={config}
        onChangeConfig={setConfig}
        onRunAnalysis={handleRunAnalysis}
        onReset={handleResetConfig}
        isAnalyzing={analysisMutation.isPending}
      />

      {/* 3. 4 Statistical Metric Cards - Standardized to match DataTableKPIs */}
      <AnalysisStatsCards
        statistics={resultData.statistics}
        method={config.method}
      />

      {/* 4. Visualizer & Policy Insights - Standardized 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7">
          <AnalysisVisualizer
            chartData={resultData.chartData}
            method={config.method}
            variableX={config.variableX}
            variableY={config.variableY}
            category={config.category}
          />
        </div>

        <div className="lg:col-span-5">
          <AnalysisNarrativeCard
            insights={resultData.insights}
            statistics={resultData.statistics}
            config={config}
          />
        </div>
      </div>
    </div>
  )
}
