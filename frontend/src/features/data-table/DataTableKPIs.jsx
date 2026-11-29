
import React from 'react'
import { Database, MapPin, Columns3, FolderOpen } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'

export function DataTableKPIs({
  totalRecords = 0,
  totalRegions = 0,
  columnCount = 0,
  datasetLabel = '-',
}) {
  const kpis = [
    {
      id: 'total-records',
      title: 'Total Data',
      value: totalRecords.toLocaleString('id-ID'),
      unit: 'Record',
      subtitle: 'Jumlah data pada dataset terpilih',
      icon: Database,
      iconBg: 'bg-blue-50 text-primary',
    },
    {
      id: 'total-regions',
      title: 'Wilayah Terdata',
      value: totalRegions.toLocaleString('id-ID'),
      unit: 'Wilayah',
      subtitle: 'Wilayah yang memiliki data',
      icon: MapPin,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      id: 'total-columns',
      title: 'Kolom Data',
      value: columnCount.toLocaleString('id-ID'),
      unit: 'Kolom',
      subtitle: 'Jumlah atribut pada tabel',
      icon: Columns3,
      iconBg: 'bg-violet-50 text-violet-600',
    },
    {
      id: 'selected-dataset',
      title: 'Dataset Aktif',
      value: datasetLabel,
      unit: '',
      subtitle: 'Dataset yang sedang ditampilkan',
      icon: FolderOpen,
      iconBg: 'bg-amber-50 text-amber-600',
      isLabel: true,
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

                <div className="flex items-baseline gap-1.5 mt-2 mb-0.5 min-w-0">
                  <span
                    className={`font-bold font-mono tracking-tight text-gray-900 ${
                      kpi.isLabel
                        ? 'text-base break-words'
                        : 'text-2xl'
                    }`}
                  >
                    {kpi.value}
                  </span>

                  {kpi.unit && (
                    <span className="text-xs font-medium text-gray-500">
                      {kpi.unit}
                    </span>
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
