import React from 'react'
import { Badge } from './Badge'
import { cn } from '@/utils/cn'

/**
 * Header standar setiap halaman dashboard.
 * Aturan: judul maks. ~5 kata, deskripsi satu kalimat pendek (< 90 karakter).
 */
export function PageHeader({
  title,
  description,
  subtitle,
  badge,
  badgeText,
  badgeVariant = 'neutral',
  actions,
  className,
}) {
  const desc = description || subtitle
  const renderedBadge = badge || (badgeText ? <Badge variant={badgeVariant} size="xs">{badgeText}</Badge> : null)

  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-gray-200/80',
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight text-gray-900">{title}</h1>
          {renderedBadge}
        </div>
        {desc && <p className="mt-1 text-xs text-gray-500">{desc}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
