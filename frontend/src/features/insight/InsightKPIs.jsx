import React from 'react'
import { AlertTriangle, TrendingUp } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function InsightKPIs({ sorotanUtama = [], kpis }) {
  const cards =
    Array.isArray(sorotanUtama) && sorotanUtama.length > 0
      ? sorotanUtama
      : [
          {
            id: 'klaster',
            judul: 'Distribusi Klaster K-Means',
            badge: kpis?.klasterKmeans?.status || 'Model AI K2',
            badgeVariant: kpis?.klasterKmeans?.badge || 'info',
            deskripsi:
              `${kpis?.klasterKmeans?.nilai || '-'}. ${kpis?.klasterKmeans?.subnilai || ''}`.trim(),
          },
          {
            id: 'sektor',
            judul: 'Tenaga Kerja & Sarana SD–SMP',
            badge: kpis?.tenagaKerja?.status || 'Tenaga Kerja',
            badgeVariant: kpis?.tenagaKerja?.badge || 'success',
            deskripsi:
              `${kpis?.tenagaKerja?.nilai || '-'} • ${kpis?.pendidikanSd?.subnilai || ''}`.trim(),
          },
        ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {cards.map((card, idx) => (
        <Card
          key={card.id || idx}
          className="border border-gray-200/90 rounded-2xl bg-white shadow-2xs"
        >
          <CardContent className="p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {idx === 0 ? (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <h2 className="text-sm font-bold text-gray-900">{card.judul}</h2>
              </div>
              <Badge variant={card.badgeVariant || 'neutral'} size="xs">
                {card.badge}
              </Badge>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">{card.deskripsi}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
