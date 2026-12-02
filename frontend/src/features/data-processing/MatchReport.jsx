import React from 'react'
import { CheckCircle2, AlertTriangle, FileCheck2, Download } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { useUIStore } from '@/store/useUIStore'

export function MatchReport({ reportData, isLoading, isError, onRetry }) {
  const { addToast } = useUIStore()

  const handleDownloadFix = () => {
    addToast({
      type: 'info',
      title: 'Unduh Berkas Perbaikan',
      message: 'Mengunduh berkas koreksi baris ditolak (Data_Perbaikan_Inkonsistensi.csv)...',
    })
  }

  return (
    <Card className="flex flex-col h-full border border-surface-border">
      <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold text-gray-900">
              Laporan Pencocokan Skema Data
            </CardTitle>
            <p className="text-[11px] text-gray-500 font-normal">
              Hasil validasi otomatis format data terhadap repositori SI TUAH
            </p>
          </div>
        </div>

        {reportData && (
          <button
            type="button"
            onClick={handleDownloadFix}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-dark transition-colors px-2.5 py-1.5 rounded-lg hover:bg-blue-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Berkas Perbaikan</span>
          </button>
        )}
      </CardHeader>

      <CardContent className="p-5 flex-1 flex flex-col justify-center">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : isError ? (
          <ErrorState message="Gagal memuat laporan pencocokan skema." onRetry={onRetry} />
        ) : !reportData ? (
          <p className="text-xs text-gray-400 text-center py-4">Laporan tidak tersedia.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Kolom Cocok */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-gray-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Kolom Cocok
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-xl font-bold text-gray-900">
                    {reportData.matchedColumns}
                  </span>
                  <span className="text-xs text-gray-400">/ {reportData.totalColumns}</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>100% Sesuai Skema</span>
                </div>
              </div>

              {/* Baris Valid */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-gray-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Baris Valid
                </span>
                <p className="text-xl font-bold text-gray-900 mt-1 font-mono">
                  {reportData.validRows.toLocaleString('id-ID')}
                </p>
                <span className="text-[11px] text-gray-500 mt-1 block">Siap diagregasi</span>
              </div>

              {/* Baris Ditolak */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-gray-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Baris Ditolak
                </span>
                <p className="text-xl font-bold text-rose-600 mt-1 font-mono">
                  {reportData.rejectedRows}
                </p>
                <div className="flex items-center gap-1 text-[11px] text-amber-600 font-medium mt-1">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Anomali format</span>
                </div>
              </div>

              {/* Skor Kecocokan */}
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50/50 border border-blue-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Tingkat Akurasi
                </span>
                <p className="text-xl font-extrabold text-primary mt-1 font-mono">
                  {String(reportData.matchPercentage).replace('.', ',')}%
                </p>
                <span className="text-[11px] text-blue-700/80 mt-1 block">Kualitas Sangat Baik</span>
              </div>
            </div>

            {/* Note / Info Box */}
            <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-100/80 text-[11px] text-blue-800 leading-relaxed flex items-center justify-between">
              <span>
                <strong>Catatan Validasi:</strong>{' '}
                {reportData.note ||
                  (reportData.rejectedRows > 0
                    ? `${reportData.rejectedRows} baris ditolak saat validasi skema.`
                    : `Seluruh ${reportData.validRows} baris sesuai dengan skema database SI TUAH.`)}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
