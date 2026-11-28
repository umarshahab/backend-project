import React from 'react'
import { TrendingDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { AreaTrendChart } from '@/components/charts/AreaTrendChart'

export function InsightTrendsChart({ trenTahunan }) {
  const defaultTrends = [
    { tahun: '2021', persentase: 11.8, miskin: 37400, target: 12.0, penurunan: '-0,3%' },
    { tahun: '2022', persentase: 11.2, miskin: 35800, target: 11.5, penurunan: '-0,6%' },
    { tahun: '2023', persentase: 10.8, miskin: 34800, target: 11.0, penurunan: '-0,4%' },
    { tahun: '2024', persentase: 10.5, miskin: 34200, target: 10.6, penurunan: '-0,3%' },
    { tahun: '2025', persentase: 10.4, miskin: 34180, target: 10.2, penurunan: '-0,1%' },
  ]

  const dataList = trenTahunan && trenTahunan.length > 0 ? trenTahunan : defaultTrends

  const chartData = {
    years: dataList.map((t) => t.tahun),
    series: [
      {
        name: 'Realisasi Kemiskinan (%)',
        color: '#0284C7', // primary blue
        data: dataList.map((t) => t.persentase),
      },
      {
        name: 'Target RPJMD (%)',
        color: '#94A3B8', // slate gray
        data: dataList.map((t) => t.target),
      },
    ],
  }

  return (
    <Card className="border border-gray-200/90 rounded-xl bg-white shadow-soft">
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-primary" />
            <div>
              <h2 className="text-sm font-semibold text-gray-900 tracking-tight">
                Tren Historis 5 Tahun (2021–2025): Realisasi vs Target RPJMD
              </h2>
              <p className="text-xs text-gray-500">
                Pemantauan longitudinal capaian terhadap target RPJMD Kota Dumai
              </p>
            </div>
          </div>
          <Badge variant="neutral" size="xs">BPS & Bappeda</Badge>
        </div>

        {/* 2-Column Layout: Chart & Yearly Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Chart Left (7 Cols) */}
          <div className="lg:col-span-7">
            <AreaTrendChart data={chartData} height={260} />
          </div>

          {/* Table / List Right (5 Cols) */}
          <div className="lg:col-span-5 bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-200">
              <span className="text-xs font-semibold text-gray-800">Perincian Tahunan</span>
              <Badge variant="neutral" size="xs">Kota Dumai</Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-2xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="pb-2 font-medium">Tahun</th>
                    <th className="pb-2 text-right font-medium">Realisasi</th>
                    <th className="pb-2 text-right font-medium">Target</th>
                    <th className="pb-2 text-right font-medium">Penduduk</th>
                    <th className="pb-2 text-right font-medium">YoY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {dataList.map((row) => (
                    <tr key={row.tahun} className="hover:bg-white/80 transition-colors">
                      <td className="py-2.5 font-mono font-bold text-gray-900 text-xs">
                        {row.tahun}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-blue-700 text-xs">
                        {row.persentase}%
                      </td>
                      <td className="py-2.5 text-right font-mono text-gray-500 text-xs">
                        {row.target}%
                      </td>
                      <td className="py-2.5 text-right font-mono text-gray-700 text-2xs">
                        {(row.miskin || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 text-right">
                        <Badge variant="success" size="xs">
                          {row.penurunan}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-2xs text-gray-600">
              <span>Penurunan Kumulatif:</span>
              <span className="font-bold text-emerald-700 font-mono">-1,4% (-3.220 Jiwa)</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
