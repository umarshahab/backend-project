import React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/utils/cn'

export function Select({
  options = [],
  value,
  onChange,
  placeholder = 'Pilih opsi...',
  label,
  error,
  className,
  disabled = false,
  ...props
}) {
  return (
    <div className="w-full">
      {label && <label className="form-label">{label}</label>}
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          disabled={disabled}
          className={cn(
            'form-input appearance-none pr-10 cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed',
            error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-200',
            className
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt
            const lbl = typeof opt === 'object' ? opt.label : opt
            return (
              <option key={val} value={val}>
                {lbl}
              </option>
            )
          })}
        </select>
        <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
      {error && <p className="text-[11px] text-rose-600 mt-1 font-medium">{error}</p>}
    </div>
  )
}
