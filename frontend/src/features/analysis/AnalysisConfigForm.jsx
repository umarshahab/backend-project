
import React from 'react'
import { BrainCircuit, Database, RefreshCw } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

export function AnalysisConfigForm({
  onRunAnalysis,
  isAnalyzing = false,
}) {
  return (
    <Card className="border border-surface-border bg-white shadow-soft">
      <CardContent className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <BrainCircuit className="w-4 h-4" />
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Konfigurasi Model Analisis
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Pengolahan data menggunakan model machine learning
                yang telah disediakan untuk Kota Dumai.
              </p>
            </div>
          </div>

          <Badge variant="info">
            D-Residual K-Means K2
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <div className="flex items-center gap-2 text-gray-500 mb-1">
              <Database className="w-3.5 h-3.5" />
              <span className="text-xs">Sumber Data</span>
            </div>
            <p className="text-xs font-semibold text-gray-800">
              Supabase Kota Dumai
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <div className="flex items-center gap-2 text-gray-500 mb-1">
              <BrainCircuit className="w-3.5 h-3.5" />
              <span className="text-xs">Metode</span>
            </div>
            <p className="text-xs font-semibold text-gray-800">
              K-Means D-Residual
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <div className="flex items-center gap-2 text-gray-500 mb-1">
              <Database className="w-3.5 h-3.5" />
              <span className="text-xs">Unit Analisis</span>
            </div>
            <p className="text-xs font-semibold text-gray-800">
              Kelurahan Kota Dumai
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            Klik tombol untuk mengambil ulang data dan hasil analisis
            terbaru dari backend.
          </p>

          <Button
            variant="secondary"
            size="sm"
            onClick={onRunAnalysis}
            disabled={isAnalyzing}
            className="text-xs shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 mr-1.5 ${
                isAnalyzing ? 'animate-spin' : ''
              }`}
            />
            {isAnalyzing ? 'Memuat Analisis...' : 'Muat Ulang Analisis'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
