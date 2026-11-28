import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/utils/cn'

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-md',
  className,
}) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: Fullscreen subtle glass scrim without dark bounding box */}
      <div
        className="fixed inset-0 bg-slate-900/10 backdrop-blur-[1px] transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Dialog box: Clean crisp border and subtle elegant elevation */}
      <div
        data-lenis-prevent="true"
        className={cn(
          'relative w-full bg-white rounded-2xl shadow-[0_16px_40px_-8px_rgba(15,23,42,0.12),0_6px_16px_-4px_rgba(15,23,42,0.06)] border border-slate-200/90 z-10 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200 ease-out',
          maxWidth,
          className
        )}
      >
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div>
            <h3 className="text-base font-semibold text-gray-900">{title}</h3>
            {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">{children}</div>
      </div>
    </div>
  )

  if (mounted && typeof document !== 'undefined') {
    return createPortal(modalContent, document.body)
  }

  return modalContent
}
