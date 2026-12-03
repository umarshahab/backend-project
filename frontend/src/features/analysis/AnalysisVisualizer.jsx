
import React, { useRef } from 'react'
import { Download, BarChart2 } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { BarHorizontalChart } from '@/components/charts/BarHorizontalChart'
import { useUIStore } from '@/store/useUIStore'

export function AnalysisVisualizer({
  chartData,
  method = 'K-Means D-Residual K2',
}) {
  const chartRef = useRef(null)
  const { addToast } = useUIStore()

  const labels = chartData?.labels || []
  const values = chartData?.values || []

  const total = values.reduce(
    (sum, value) => sum + Number(value || 0),
    0
  )

  const dominantIndex = values.length
    ? values.indexOf(Math.max(...values))
    : -1

  const dominantCluster =
    dominantIndex >= 0 ? labels[dominantIndex] : '-'

  const handleExportPNG = () => {
    try {
      const chartInstance = chartRef.current

      if (!chartInstance) {
        throw new Error('Canvas grafik tidak ditemukan')
      }

      const imageUri = chartInstance.toBase64Image()
      const link = document.createElement('a')

      link.href = imageUri
      link.download = 'Grafik_Cluster_SITUAH.png'

      document.body.appendChild(link)
      link.click()
      link.remove()

      addToast({
        type: 'success',
        title: 'Ekspor Grafik Berhasil',
        message: 'Grafik distribusi cluster berhasil disimpan.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Mengekspor',
        message: 'Grafik belum tersedia untuk diekspor.',
      })
    }
  }

  return (
    <Card className="flex flex-col h-full border border-surface-border shadow-soft bg-white">
      <CardContent className="p-5 flex-1 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <BarChart2 className="w-4 h-4" />
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Distribusi Hasil Clustering
              </h3>

              <p className="text-xs text-gray-500 mt-0.5">
                Model: <span className="font-semibold text-gray-700">{method}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <Badge variant="neutral">
              {total} Kelurahan
            </Badge>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={Download}
              onClick={handleExportPNG}
              disabled={!values.length}
              className="text-xs"
            >
              Ekspor PNG
            </Button>
          </div>
        </div>

        {labels.length > 0 ? (
          <>
            <div className="w-full my-1">
              <BarHorizontalChart
                ref={chartRef}
                labels={labels}
                values={values}
                height={260}
                label="Jumlah Kelurahan"
                unit="Kelurahan"
              />
            </div>

            <div className="pt-4 mt-auto border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <span>
                Cluster dengan jumlah anggota terbanyak:
                <strong className="text-gray-900 ml-1">
                  {dominantCluster}
                </strong>
              </span>

              <span>
                Total observasi: {total} kelurahan
              </span>
            </div>
          </>
        ) : (
          <div className="min-h-[260px] flex items-center justify-center text-xs text-gray-400">
            Data distribusi cluster belum tersedia.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
