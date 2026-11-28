import React from 'react'
import { Users, AlertTriangle, Activity, MapPin } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'

export function DataTableKPIs({
  totalPenduduk = 328479,
  totalMiskin = 34180,
  avgPersentase = 10.4,
  totalKecamatan = 7,
  year = 2025,
}) {
  const kpis = [
    {
      id: 'total-penduduk',
      title: 'Total Penduduk Dumai',
      value: totalPenduduk.toLocaleString('id-ID'),
      unit: 'Jiwa',
      subtitle: `Basis sensus kependudukan tahun ${year}`,
      icon: Users,
      iconBg: 'bg-blue-50 text-primary',
    },
    {
      id: 'total-miskin',
      title: 'Total Penduduk Miskin',
      value: totalMiskin.toLocaleString('id-ID'),
      unit: 'Jiwa',
      subtitle: 'Terdata dalam registrasi sosial terpadu',
      icon: AlertTriangle,
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      id: 'avg-persentase',
      title: 'Rata-rata Kemiskinan',
      value: `${avgPersentase.toString().replace('.', ',')}%`,
      unit: '',
      subtitle: `Rerata tertimbang ${totalKecamatan} kecamatan`,
      icon: Activity,
      iconBg: 'bg-rose-50 text-rose-600',
    },
    {
      id: 'total-kecamatan',
      title: 'Kecamatan Terdata',
      value: totalKecamatan,
      unit: 'Wilayah',
      subtitle: 'Cakupan integrasi data spasial 100%',
      icon: MapPin,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi) => {
        const Icon = kpi.icon
        return (
          <Card
            key={kpi.id}
            className="border border-gray-200/80 rounded-xl hover:shadow-card-hover transition-all duration-200 bg-white flex flex-col justify-between h-full shadow-2xs"
          >
            <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full flex-1">
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="text-xs font-medium text-gray-500 leading-snug">
                    {kpi.title}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${kpi.iconBg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-1.5 mt-2 mb-0.5">
                  <span className="text-2xl font-bold font-mono tracking-tight text-gray-900">
                    {kpi.value}
                  </span>
                  {kpi.unit && (
                    <span className="text-xs font-medium text-gray-500">{kpi.unit}</span>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-1.5 text-2xs text-gray-500">
                <span className="line-clamp-1">{kpi.subtitle}</span>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
