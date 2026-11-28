import React from 'react'
import { TrendingUp, BarChart2, Sliders, CheckCircle2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function AnalysisStatsCards({ statistics, method = 'Korelasi Pearson' }) {
  if (!statistics) return null

  const stats = [
    {
      id: 'correlation',
      title: 'Koefisien Korelasi (r)',
      value: statistics.correlation || '0,87',
      badge: 'Sangat Kuat',
      badgeVariant: 'success',
      description: 'Arah korelasi linier berbanding lurus',
      icon: TrendingUp,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      id: 'r-squared',
      title: 'Koefisien Determinasi (R²)',
      value: statistics.rSquared || '0,76',
      badge: '76% Terjelaskan',
      badgeVariant: 'info',
      description: `Proporsi variansi model ${method}`,
      icon: BarChart2,
      iconBg: 'bg-blue-50 text-primary',
    },
    {
      id: 'std-dev',
      title: 'Standar Deviasi (σ)',
      value: statistics.stdDev || '1.492',
      badge: 'Sebaran Data',
      badgeVariant: 'neutral',
      description: 'Tingkat dispersi nilai antar wilayah',
      icon: Sliders,
      iconBg: 'bg-purple-50 text-purple-600',
    },
    {
      id: 'mean',
      title: 'Nilai Rata-rata (Mean)',
      value: statistics.mean || '4.347',
      badge: '7 Wilayah',
      badgeVariant: 'neutral',
      description: 'Rerata observasi agregat Kota Dumai',
      icon: CheckCircle2,
      iconBg: 'bg-amber-50 text-amber-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((item) => {
        const Icon = item.icon
        return (
          <Card
            key={item.id}
            className="border border-gray-200/80 rounded-xl hover:shadow-card-hover transition-all duration-200 bg-white flex flex-col justify-between h-full shadow-2xs"
          >
            <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full flex-1">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-gray-500 leading-snug">
                    {item.title}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${item.iconBg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <div className="flex items-baseline gap-2 mt-2 mb-0.5">
                  <span className="text-2xl font-bold tracking-tight text-gray-900 font-mono">
                    {item.value}
                  </span>
                  {item.badge && (
                    <Badge variant={item.badgeVariant} size="xs">
                      {item.badge}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-1.5 text-2xs text-gray-500">
                <span className="line-clamp-1">{item.description}</span>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
