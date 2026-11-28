import React from 'react'
import { Card } from './Card'
import { Badge } from './Badge'
import { cn } from '@/utils/cn'

const toneClasses = {
  neutral: 'text-gray-400',
  primary: 'text-primary',
  success: 'text-emerald-600',
  warning: 'text-amber-600',
  danger: 'text-rose-600',
  info: 'text-blue-600',
}

/**
 * Kartu metrik (KPI) standar dashboard profesional.
 * Mendukung prop label/title, value, hint/sublabel, badge/badgeText.
 */
export function StatCard({
  label,
  title,
  value,
  hint,
  sublabel,
  icon: Icon,
  tone = 'neutral',
  badge,
  badgeText,
  badgeVariant = 'neutral',
  className,
}) {
  const cardLabel = label || title
  const cardHint = hint || sublabel
  const renderedBadge = badge || (badgeText ? <Badge variant={badgeVariant} size="xs">{badgeText}</Badge> : null)

  return (
    <Card className={cn('p-4 border border-gray-200/80 rounded-xl bg-white shadow-2xs hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between', className)}>
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium text-gray-500">{cardLabel}</p>
          {Icon && <Icon className={cn('h-4 w-4 shrink-0', toneClasses[tone] || 'text-gray-400')} />}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <p className="text-2xl font-bold tracking-tight text-gray-900 tabular-nums font-mono">{value}</p>
          {renderedBadge}
        </div>
      </div>
      {cardHint && <p className="mt-2 truncate text-xs text-gray-500">{cardHint}</p>}
    </Card>
  )
}

export function StatGrid({ children, cols = 4, className }) {
  const gridCols = cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'
  return (
    <div className={cn('grid grid-cols-1 gap-4', gridCols, className)}>
      {children}
    </div>
  )
}
