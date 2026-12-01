import React from 'react'
import { FileCheck2, AlertTriangle, CheckCircle, Flame } from 'lucide-react'
import { StatCard, StatGrid } from '@/components/ui/StatCard'

export function RecommendationKPIs({ summary }) {
  const cards = [
    {
      title: 'Total Rekomendasi',
      value: summary?.total ?? 0,
      sublabel: `${summary?.diterapkan ?? 0} Diterapkan`,
      badgeText: 'Aktif',
      badgeVariant: 'info',
      icon: FileCheck2,
    },
    {
      title: 'Prioritas Tinggi',
      value: summary?.tinggi ?? 0,
      sublabel: 'Butuh intervensi segera',
      badgeText: 'Kritis',
      badgeVariant: 'danger',
      icon: Flame,
    },
    {
      title: 'Prioritas Sedang',
      value: summary?.sedang ?? 0,
      sublabel: 'Penjadwalan anggaran',
      badgeText: 'Menengah',
      badgeVariant: 'warning',
      icon: AlertTriangle,
    },
    {
      title: 'Prioritas Rendah',
      value: summary?.rendah ?? 0,
      sublabel: 'Program rutin sektoral',
      badgeText: 'Reguler',
      badgeVariant: 'success',
      icon: CheckCircle,
    },
  ]

  return (
    <StatGrid cols={4}>
      {cards.map((card, idx) => (
        <StatCard
          key={idx}
          title={card.title}
          value={card.value}
          sublabel={card.sublabel}
          badgeText={card.badgeText}
          badgeVariant={card.badgeVariant}
          icon={card.icon}
        />
      ))}
    </StatGrid>
  )
}
