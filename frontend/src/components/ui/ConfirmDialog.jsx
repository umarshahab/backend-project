import React from 'react'
import { AlertTriangle } from 'lucide-react'
import { Modal } from './Modal'
import { Button } from './Button'

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Konfirmasi Tindakan',
  message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'primary', // 'primary' | 'danger'
  loading = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-sm">
      <div className="flex flex-col items-center text-center pt-1 pb-4">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
            variant === 'danger'
              ? 'bg-rose-50 text-rose-600'
              : 'bg-blue-50 text-primary'
          }`}
        >
          <AlertTriangle className="w-6 h-6" />
        </div>
        <p className="text-xs text-gray-600 leading-relaxed max-w-xs">{message}</p>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant={variant}
          size="sm"
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
