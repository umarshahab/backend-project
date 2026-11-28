import React, { useRef } from 'react'
import { Download, BarChart2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { BarHorizontalChart } from '@/components/charts/BarHorizontalChart'
import { useUIStore } from '@/store/useUIStore'

export function AnalysisVisualizer({
  chartData,
  method = 'Korelasi Pearson',
  variableX: _variableX = 'Tingkat Partisipasi Angkatan Kerja',
  variableY = 'Persentase Kemiskinan',
  category = 'Kemiskinan',
}) {
  const chartRef = useRef(null)
  const { addToast } = useUIStore()

  const labels = chartData?.labels || [
    'Dumai Barat',
    'Dumai Timur',
    'Dumai Kota',
    'Dumai Selatan',
    'Bukit Kapur',
    'Sungai Sembilan',
    'Medang Kampai',
  ]
  const values = chartData?.values || [7120, 5480, 4110, 3250, 3920, 3670, 2880]

  const handleExportPNG = () => {
    try {
      const chartInstance = chartRef.current
      if (!chartInstance) {
        throw new Error('Canvas grafik tidak ditemukan')
      }

      // Convert Chart.js canvas to base64 PNG
      const imageUri = chartInstance.toBase64Image()
      const link = document.createElement('a')
      link.href = imageUri
      link.download = `Grafik_Analisis_${category.replace(/\s+/g, '_')}_Dumai.png`
      document.body.appendChild(link)
      link.click()
      link.remove()

      addToast({
        type: 'success',
        title: 'Ekspor Grafik Berhasil',
        message: 'Gambar grafik analisis berhasil disimpan dalam format PNG resolusi tinggi.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Mengekspor',
        message: 'Tidak dapat mengunduh gambar grafik. Pastikan grafik telah termuat sempurna.',
      })
    }
  }

  return (
    <Card className="flex flex-col h-full border border-surface-border shadow-soft bg-white">
      <CardContent className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header Bar matching standard card headers */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                <BarChart2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900 tracking-tight">
                  Visualisasi Distribusi Spasial Antar Kecamatan
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Model: <span className="font-semibold text-gray-700">{method}</span> • Indikator: <span className="font-medium text-gray-700">{variableY}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <Badge variant="neutral">7 Kecamatan</Badge>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={Download}
                onClick={handleExportPNG}
                className="text-xs"
              >
                Ekspor PNG
              </Button>
            </div>
          </div>

          {/* Chart Container - height 260px cleanly fitting the space */}
          <div className="w-full my-1">
            <BarHorizontalChart
              ref={chartRef}
              labels={labels}
              values={values}
              height={260}
              label={`Observasi (${variableY})`}
            />
          </div>
        </div>

        {/* Footer Statistics Bar matching CategoryCard */}
        <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1.5 font-medium text-gray-700">
            <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block shrink-0"></span>
            <span>Konsentrasi tertinggi di <strong className="font-bold text-gray-900">Dumai Barat ({values[0]?.toLocaleString('id-ID')} Jiwa)</strong></span>
          </div>
          <span className="text-gray-400">Sumber: Repositori Sektoral Dumai</span>
        </div>
      </CardContent>
    </Card>
  )
}
