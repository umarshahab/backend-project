import React from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/utils/cn'

export function ErrorState({
  title = 'Gagal Memuat Data',
  message = 'Terjadi kendala saat mengambil data dari server. Silakan coba kembali.',
  onRetry,
  className,
}) {
  return (
    <div className={cn('p-6 rounded-card border border-rose-200 bg-rose-50/60 flex flex-col items-center text-center', className)}>
      <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h4 className="text-sm font-semibold text-rose-900">{title}</h4>
      <p className="text-xs text-rose-700 max-w-sm mt-1 mb-4 leading-relaxed">{message}</p>
      {onRetry && (
        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          leftIcon={RefreshCw}
          className="border-rose-300 text-rose-700 hover:bg-rose-100"
        >
          Coba Lagi
        </Button>
      )}
    </div>
  )
}
