import React from 'react'
import {
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  FileSpreadsheet,
  Trash2,
  ChevronRight,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { cn } from '@/utils/cn'

export function ProcessingQueue({
  datasets = [],
  selectedDatasetId,
  onSelectDataset,
  onDeleteDataset,
  isLoading,
  isError,
  onRetry,
}) {
  return (
    <Card className="flex flex-col h-full border border-surface-border">
      <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          <CardTitle className="text-sm font-bold text-gray-900">
            Riwayat & Antrean Pemrosesan
          </CardTitle>
        </div>
        <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
          {datasets.length} Berkas
        </span>
      </CardHeader>

      <CardContent className="p-0 flex-1 divide-y divide-gray-100 overflow-y-auto max-h-[500px]">
        {isLoading ? (
          <div className="p-4 space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : isError ? (
          <div className="p-5">
            <ErrorState message="Gagal memuat antrean pemrosesan." onRetry={onRetry} />
          </div>
        ) : datasets.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-xs">Belum ada berkas dalam antrean pengolahan.</p>
          </div>
        ) : (
          datasets.map((item) => {
            const isSelected = item.id === selectedDatasetId
            const isProcessing = item.status === 'processing'
            const isSuccess = item.status === 'success'
            const isReady = item.status === 'ready'

            return (
              <div
                key={item.id}
                onClick={() => onSelectDataset(item)}
                className={cn(
                  'p-4 transition-all cursor-pointer flex flex-col gap-2.5 hover:bg-slate-50 relative group',
                  isSelected && 'bg-blue-50/50 border-l-4 border-l-primary'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold',
                        isSuccess
                          ? 'bg-emerald-100 text-emerald-700'
                          : isProcessing
                          ? 'bg-amber-100 text-amber-700'
                          : isReady
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-rose-100 text-rose-700'
                      )}
                    >
                      {item.type === 'csv'
                        ? 'CSV'
                        : item.type === 'manual'
                        ? 'INP'
                        : 'XLS'}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate group-hover:text-primary transition-colors">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {item.size} • {item.uploader} • {item.timeAgo}
                      </p>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isProcessing ? (
                      <Badge variant="warning" className="flex items-center gap-1 text-[10px]">
                        <Loader2 className="w-3 h-3 animate-spin text-amber-600" />
                        <span>Diproses ({item.progress}%)</span>
                      </Badge>
                    ) : isSuccess ? (
                      <Badge variant="success" className="flex items-center gap-1 text-[10px]">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Selesai</span>
                      </Badge>
                    ) : isReady ? (
                      <Badge variant="info" className="flex items-center gap-1 text-[10px]">
                        <Clock className="w-3 h-3 text-blue-600" />
                        <span>Siap Diproses</span>
                      </Badge>
                    ) : (
                      <Badge variant="danger" className="flex items-center gap-1 text-[10px]">
                        <XCircle className="w-3 h-3 text-rose-600" />
                        <span>Gagal</span>
                      </Badge>
                    )}

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onDeleteDataset(item)
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-rose-600 transition-all rounded hover:bg-white"
                      title="Hapus berkas"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <ChevronRight
                      className={cn(
                        'w-4 h-4 text-gray-400 transition-transform',
                        isSelected && 'text-primary transform translate-x-0.5'
                      )}
                    />
                  </div>
                </div>

                {/* Progress bar if processing */}
                {isProcessing && (
                  <div className="w-full bg-amber-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-amber-500 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}

                {/* Category & Rows footer */}
                <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 font-medium text-gray-700">
                    {item.category}
                  </span>
                  <span>{item.rows?.toLocaleString('id-ID')} baris data</span>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
