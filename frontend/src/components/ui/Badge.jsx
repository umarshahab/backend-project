import React from 'react'
import { cn } from '@/utils/cn'

const badgeVariants = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  neutral: 'bg-gray-100 text-gray-700 border-gray-200',
  draft: 'bg-slate-100 text-slate-600 border-slate-200',
}

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
  ...props
}) {
  const sizeClasses =
    size === 'xs'
      ? 'px-2 py-0.5 text-2xs font-semibold'
      : size === 'sm'
      ? 'px-2 py-0.5 text-xs'
      : 'px-2.5 py-1 text-xs font-medium'
  const variantClass = badgeVariants[variant] || badgeVariants.neutral

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors',
        sizeClasses,
        variantClass,
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn('w-1.5 h-1.5 rounded-full', {
            'bg-emerald-500': variant === 'success',
            'bg-amber-500': variant === 'warning',
            'bg-rose-500': variant === 'danger',
            'bg-blue-500': variant === 'info',
            'bg-gray-400': variant === 'neutral' || variant === 'draft',
          })}
        />
      )}
      {children}
    </span>
  )
}
