import React from 'react'

export function MapLegend({ wilayahList = [] }) {
  // Sort priority from 1 to 7
  const sorted = [...wilayahList].sort((a, b) => (a.prioritas || 0) - (b.prioritas || 0))

  return (
    <div className="bg-white/95 backdrop-blur-sm p-4 rounded-xl border border-gray-200/80 shadow-md text-xs space-y-3 max-w-xs">
      <div className="flex items-center gap-1.5 font-bold text-gray-800 text-[13px] tracking-tight">
        <span className="text-amber-500">★</span>
        <span>Wilayah Prioritas Kemiskinan</span>
      </div>

      {/* Color scale gradient bar */}
      <div>
        <div className="h-2.5 rounded-full w-full bg-gradient-to-r from-[#1B5E20] via-[#2E934F] via-[#52B774] to-[#C2EBD0] shadow-inner" />
        <div className="flex justify-between text-[10px] text-gray-500 mt-1 font-medium">
          <span>Kritis (&gt;12%)</span>
          <span>Sedang</span>
          <span>Rendah (&lt;8%)</span>
        </div>
      </div>

      {/* Priority list matching PDF design */}
      <div className="space-y-1 pt-1 border-t border-gray-100 max-h-48 overflow-y-auto pr-1">
        {sorted.map((item, idx) => {
          let dotColor = '#1B5E20'
          if (item.persentase < 8) dotColor = '#96DCAD'
          else if (item.persentase < 10) dotColor = '#52B774'
          else if (item.persentase < 12) dotColor = '#2E934F'

          return (
            <div
              key={item.id || idx}
              className="flex items-center justify-between py-1 px-1.5 rounded-md hover:bg-gray-50 text-[11px]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="font-medium text-gray-800">
                  {idx + 1}. Kec. {item.nama || item.name}
                </span>
              </div>
              <span className="font-semibold text-gray-700 font-mono">
                {typeof item.persentase === 'number' ? `${item.persentase.toFixed(1).replace('.', ',')}%` : item.persentase}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
