import React from 'react'
import { Play, RotateCcw, Sliders } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

export function AnalysisConfigForm({
  options,
  config,
  onChangeConfig,
  onRunAnalysis,
  onReset,
  isAnalyzing = false,
}) {
  const categories = options?.categories || [
    'Kemiskinan',
    'Pendidikan',
    'Ketenagakerjaan',
    'Kesehatan',
    'Infrastruktur',
  ]

  const currentCategory = config.category || categories[0]
  const availableDatasets = options?.datasets?.[currentCategory] || [
    `Data ${currentCategory} Dumai 2025`,
  ]

  const variablesX = options?.variables?.x || [
    'Jumlah Penduduk',
    'Tingkat Partisipasi Angkatan Kerja',
    'Rata-rata Lama Sekolah',
    'Pengeluaran per Kapita',
  ]

  const variablesY = options?.variables?.y || [
    'Jumlah Penduduk Miskin',
    'Persentase Kemiskinan',
    'Indeks Kedalaman Kemiskinan',
    'Tingkat Pengangguran Terbuka',
  ]

  const methods = options?.methods || [
    'Korelasi Pearson',
    'Regresi Linear',
    'Statistik Deskriptif',
    'Tren Historis',
    'Perbandingan Wilayah',
    'Korelasi Spearman',
    'Klasifikasi Prioritas',
    'Clustering Wilayah',
    'Time Series Proyeksi',
    'Priority Scoring Indikator',
  ]

  const handleSubmit = (e) => {
    e.preventDefault()
    onRunAnalysis()
  }

  return (
    <Card className="border border-surface-border bg-white shadow-soft">
      <CardContent className="p-5">
        {/* Header Bar matching FileDropzone & ProcessingQueue */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 tracking-tight">
                Konfigurasi Parameter Analisis Sektoral
              </h3>
              <p className="text-xs text-gray-500">
                Tentukan dataset multivariat dan metode analitik untuk komputasi statistik
              </p>
            </div>
          </div>
          <Badge variant="info">10 Metode Komputasi</Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Kategori Sektor */}
            <div>
              <label htmlFor="analysis-category" className="block text-xs font-semibold text-gray-700 mb-1">
                Kategori Sektor
              </label>
              <select
                id="analysis-category"
                value={config.category}
                onChange={(e) => {
                  const newCat = e.target.value
                  const datasets = options?.datasets?.[newCat] || []
                  onChangeConfig({
                    ...config,
                    category: newCat,
                    dataset: datasets[0] || `Data ${newCat} Dumai 2025`,
                  })
                }}
                className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Dataset Terkait */}
            <div>
              <label htmlFor="analysis-dataset" className="block text-xs font-semibold text-gray-700 mb-1">
                Dataset Sumber
              </label>
              <select
                id="analysis-dataset"
                value={config.dataset}
                onChange={(e) => onChangeConfig({ ...config, dataset: e.target.value })}
                className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
              >
                {availableDatasets.map((ds) => (
                  <option key={ds} value={ds}>
                    {ds}
                  </option>
                ))}
              </select>
            </div>

            {/* Metode Analisis */}
            <div>
              <label htmlFor="analysis-method" className="block text-xs font-semibold text-gray-700 mb-1">
                Metode Analisis
              </label>
              <select
                id="analysis-method"
                value={config.method}
                onChange={(e) => onChangeConfig({ ...config, method: e.target.value })}
                className="w-full px-3 py-2 text-xs text-primary font-semibold bg-blue-50/30 border border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              >
                {methods.map((met) => (
                  <option key={met} value={met}>
                    {met}
                  </option>
                ))}
              </select>
            </div>

            {/* Variabel X */}
            <div>
              <label htmlFor="analysis-var-x" className="block text-xs font-semibold text-gray-700 mb-1">
                Variabel X (Independen)
              </label>
              <select
                id="analysis-var-x"
                value={config.variableX}
                onChange={(e) => onChangeConfig({ ...config, variableX: e.target.value })}
                className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
              >
                {variablesX.map((vx) => (
                  <option key={vx} value={vx}>
                    {vx}
                  </option>
                ))}
              </select>
            </div>

            {/* Variabel Y */}
            <div>
              <label htmlFor="analysis-var-y" className="block text-xs font-semibold text-gray-700 mb-1">
                Variabel Y (Dependen)
              </label>
              <select
                id="analysis-var-y"
                value={config.variableY}
                onChange={(e) => onChangeConfig({ ...config, variableY: e.target.value })}
                className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
              >
                {variablesY.map((vy) => (
                  <option key={vy} value={vy}>
                    {vy}
                  </option>
                ))}
              </select>
            </div>

            {/* Tahun Basis Analisis */}
            <div>
              <label htmlFor="analysis-year" className="block text-xs font-semibold text-gray-700 mb-1">
                Tahun Anggaran Basis
              </label>
              <select
                id="analysis-year"
                value={config.year || '2025'}
                onChange={(e) => onChangeConfig({ ...config, year: e.target.value })}
                className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
              >
                <option value="2025">Tahun 2025</option>
                <option value="2024">Tahun 2024</option>
                <option value="2023">Tahun 2023</option>
              </select>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary transition-colors font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Parameter</span>
            </button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              leftIcon={Play}
              loading={isAnalyzing}
              className="text-xs"
            >
              Jalankan Analisis
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
