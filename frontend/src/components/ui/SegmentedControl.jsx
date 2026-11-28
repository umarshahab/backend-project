import React from 'react'
import { cn } from '@/utils/cn'

/**
 * Kontrol segmen untuk filter singkat (mis. format, level log, status).
 * options: [{ value, label }]
 */
export function SegmentedControl({ options, value, onChange, ariaLabel, className }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-lg border border-gray-200 bg-gray-50 p-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'h-8 rounded-md px-3 text-sm font-medium transition-colors',
              active
                ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200'
                : 'text-gray-500 hover:text-gray-900'
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
