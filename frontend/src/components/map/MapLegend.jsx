import React, { useMemo } from 'react'
import {
  ALL_MAP_INDICATOR_KEYS,
  MAP_INDICATORS,
  computeWilayahMetrics,
  getActiveIndicators,
} from './mapIndicators'

export function MapLegend({
  wilayahList = [],
  selectedId = null,
  selectedIndicators = ALL_MAP_INDICATOR_KEYS,
  onSelectKecamatan,
}) {
  const activeIndicators = useMemo(
    () => getActiveIndicators(selectedIndicators),
    [selectedIndicators]
  )

  const sorted = useMemo(() => {
    const computed = computeWilayahMetrics(wilayahList, selectedIndicators)
    return [...computed].sort(
      (a, b) => (a.computedRank ?? a.prioritas ?? 99) - (b.computedRank ?? b.prioritas ?? 99)
    )
  }, [wilayahList, selectedIndicators])

  const legendTitle =
    activeIndicators.length === MAP_INDICATORS.length
      ? 'Keseluruhan Indikator'
      : activeIndicators.length === 1
      ? activeIndicators[0].label
      : `${activeIndicators.length} Indikator Terpilih`

  return (
    <div className="bg-white/95 backdrop-blur-sm p-4 rounded-xl border border-gray-200/80 shadow-md text-xs space-y-3 w-full">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-gray-800 text-[13px] tracking-tight min-w-0">
          <span className="text-amber-500 shrink-0">★</span>
          <span className="truncate">{legendTitle}</span>
        </div>
        {selectedId && onSelectKecamatan && (
          <button
            type="button"
            onClick={() => onSelectKecamatan(null)}
            className="text-[11px] font-medium text-primary hover:underline shrink-0"
          >
            Semua
          </button>
        )}
      </div>

      {/* Color scale gradient bar */}
      <div>
        <div className="h-2.5 rounded-full w-full bg-gradient-to-r from-[#15803d] via-[#22c55e] to-[#86efac] shadow-inner" />
        <div className="flex justify-between text-[10px] text-gray-500 mt-1 font-medium">
          <span>Tinggi</span>
          <span>Sedang</span>
          <span>Rendah</span>
        </div>
      </div>

      {/* Priority list */}
      <div className="space-y-1 pt-2 border-t border-gray-100">
        {sorted.map((item, idx) => {
          const rank = item.computedRank ?? item.prioritas ?? idx + 1
          const itemId = (item.id || item.nama || item.name || '')
            .toLowerCase()
            .replace(/\s+/g, '-')
          const isSelected = Boolean(selectedId && selectedId === itemId)

          let dotColor = '#86efac'
          if (rank <= 2) dotColor = '#15803d'
          else if (rank <= 5) dotColor = '#22c55e'

          const scoreText =
            activeIndicators.length === 1
              ? activeIndicators[0].formatShort(item)
              : `${item.computedKategori || '-'} • ${activeIndicators[0]?.formatShort(item) || ''}`

          return (
            <button
              key={item.id || idx}
              type="button"
              onClick={() =>
                onSelectKecamatan?.(isSelected ? null : { ...item, id: itemId })
              }
              className={`w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-left text-[11px] transition-colors ${
                isSelected
                  ? 'bg-blue-50 text-primary ring-1 ring-blue-200 font-semibold'
                  : 'hover:bg-gray-50 text-gray-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-sm shrink-0 shadow-xs border border-black/10"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="font-medium truncate">
                  {rank}. Kec. {item.nama || item.name}
                </span>
              </div>
              <span className="font-semibold text-gray-700 font-mono shrink-0 ml-2">
                {scoreText}
              </span>
            </button>
          )
        })}
      </div>

      <p className="text-[10px] text-gray-400 pt-1">
        Klik kecamatan untuk memfokuskan peta & melihat detail semua indikator.
      </p>
    </div>
  )
}
