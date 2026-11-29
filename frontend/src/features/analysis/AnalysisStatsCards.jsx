
import React from 'react'
import {
  MapPin,
  Building2,
  Layers3,
  AlertTriangle,
} from 'lucide-react'

import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

const numberFormat = new Intl.NumberFormat('id-ID')

export function AnalysisStatsCards({ summary }) {
  if (!summary) return null

  const stats = [
    {
      id: 'kelurahan',
      title: 'Jumlah Kelurahan',
      value: summary.jumlah_kelurahan ?? 0,
      description: 'Wilayah yang menjadi unit analisis',
      icon: MapPin,
      iconBg: 'bg-blue-50 text-blue-600',
      badge: 'Kelurahan',
    },
    {
      id: 'kecamatan',
      title: 'Jumlah Kecamatan',
      value: summary.jumlah_kecamatan ?? 0,
      description: 'Cakupan wilayah Kota Dumai',
      icon: Building2,
      iconBg: 'bg-purple-50 text-purple-600',
      badge: 'Kecamatan',
    },
    {
      id: 'cluster',
      title: 'Jumlah Cluster',
      value: summary.jumlah_cluster ?? 0,
      description: 'Kelompok hasil model K-Means',
      icon: Layers3,
      iconBg: 'bg-emerald-50 text-emerald-600',
      badge: 'K-Means',
    },
    {
      id: 'outlier',
      title: 'Kelurahan Ditinjau',
      value: summary.jumlah_kelurahan_outlier ?? 0,
      description: 'Wilayah dengan indikasi outlier',
      icon: AlertTriangle,
      iconBg: 'bg-amber-50 text-amber-600',
      badge: `${summary.jumlah_flag_outlier ?? 0} Flag`,
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((item) => {
        const Icon = item.icon

        return (
          <Card
            key={item.id}
            className="border border-gray-200/80 rounded-xl bg-white shadow-2xs"
          >
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-gray-500">
                  {item.title}
                </span>

                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-2xl font-bold tracking-tight text-gray-900 font-mono">
                  {numberFormat.format(Number(item.value))}
                </span>

                <Badge variant="neutral" size="xs">
                  {item.badge}
                </Badge>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-100">
                <span className="text-2xs text-gray-500">
                  {item.description}
                </span>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
