import React from 'react'

export function MapLegend({ wilayahList = [] }) {
  const sorted = [...wilayahList].sort(
    (a, b) => (a.prioritas || 99) - (b.prioritas || 99)
  )

  return (
    <div className="bg-white/95 backdrop-blur-sm p-4 rounded-xl border border-gray-200/80 shadow-md text-xs space-y-3 w-full">
      <div className="flex items-center gap-1.5 font-bold text-gray-800 text-[13px] tracking-tight">
        <span className="text-amber-500">★</span>
        <span>Wilayah Prioritas (WSM)</span>
      </div>

      {/* Color scale gradient bar */}
      <div>
        <div className="h-2.5 rounded-full w-full bg-gradient-to-r from-[#15803d] via-[#4ade80] to-[#bbf7d0] shadow-inner" />
        <div className="flex justify-between text-[10px] text-gray-500 mt-1 font-medium">
          <span>Prioritas Tinggi</span>
          <span>Sedang</span>
          <span>Rendah</span>
        </div>
      </div>

      {/* Priority list */}
      <div className="space-y-1.5 pt-2 border-t border-gray-100">
        {sorted.map((item, idx) => {
          const rank = item.prioritas || idx + 1
          let dotColor = '#bbf7d0'
          if (rank <= 2) dotColor = '#15803d'
          else if (rank <= 5) dotColor = '#4ade80'

          const score =
            typeof item.skor_wsm === 'number'
              ? item.skor_wsm.toFixed(1).replace('.', ',')
              : typeof item.persentase === 'number'
              ? `${item.persentase.toFixed(1).replace('.', ',')}%`
              : '-'

          return (
            <div
              key={item.id || idx}
              className="flex items-center justify-between py-1 px-1.5 rounded-md hover:bg-gray-50 text-[11px]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-sm shrink-0 shadow-xs"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="font-medium text-gray-800">
                  {rank}. Kec. {item.nama || item.name}
                </span>
              </div>
              <span className="font-semibold text-gray-700 font-mono">
                {score}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
