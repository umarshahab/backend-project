import React, { useState } from 'react'
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { Skeleton } from './Skeleton'
import { EmptyState } from './EmptyState'
import { cn } from '@/utils/cn'

export function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyTitle = 'Data Kosong',
  emptyDescription = 'Tidak ada baris data yang ditemukan.',
  onRowClick,
  className,
}) {
  const [sortKey, setSortKey] = useState(null)
  const [sortDirection, setSortDirection] = useState('asc')

  const handleSort = (key, sortable) => {
    if (!sortable) return
    if (sortKey === key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  const sortedData = [...data].sort((a, b) => {
    if (!sortKey) return 0
    let aVal = a[sortKey]
    let bVal = b[sortKey]

    // Handle string / numbers / percents
    if (typeof aVal === 'string' && aVal.includes('%')) {
      aVal = parseFloat(aVal.replace(',', '.').replace('%', ''))
    }
    if (typeof bVal === 'string' && bVal.includes('%')) {
      bVal = parseFloat(bVal.replace(',', '.').replace('%', ''))
    }

    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
    return 0
  })

  return (
    <div className={cn('overflow-x-auto rounded-card border border-surface-border bg-white shadow-soft', className)}>
      <table className="w-full text-left text-xs text-body-dark border-collapse">
        <thead>
          <tr className="border-b border-gray-200 bg-slate-50/75 text-gray-500 uppercase tracking-wider font-semibold">
            {columns.map((col) => (
              <th
                key={col.key || col.label}
                onClick={() => handleSort(col.key, col.sortable)}
                className={cn(
                  'px-4 py-3 select-none',
                  col.sortable && 'cursor-pointer hover:bg-slate-100 hover:text-gray-900 transition-colors',
                  col.className
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span>{col.label}</span>
                  {col.sortable && (
                    <span className="text-gray-400">
                      {sortKey === col.key ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-60" />
                      )}
                    </span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {loading ? (
            Array.from({ length: 5 }).map((_, rIdx) => (
              <tr key={`skel-${rIdx}`}>
                {columns.map((col, cIdx) => (
                  <td key={`skel-${rIdx}-${cIdx}`} className="px-4 py-3.5">
                    <Skeleton className="h-4 w-full max-w-[120px]" />
                  </td>
                ))}
              </tr>
            ))
          ) : sortedData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="p-6">
                <EmptyState title={emptyTitle} description={emptyDescription} />
              </td>
            </tr>
          ) : (
            sortedData.map((row, rIdx) => (
              <tr
                key={row.id || rIdx}
                onClick={() => onRowClick && onRowClick(row)}
                className={cn(
                  'transition-colors hover:bg-blue-50/40',
                  onRowClick && 'cursor-pointer',
                  rIdx % 2 === 1 ? 'bg-slate-50/30' : 'bg-white'
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key || col.label}
                    className={cn('px-4 py-3.5 text-gray-700 font-medium', col.className)}
                  >
                    {col.render ? col.render(row[col.key], row, rIdx) : row[col.key] ?? '-'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
