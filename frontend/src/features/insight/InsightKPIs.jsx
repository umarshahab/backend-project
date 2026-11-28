import React from 'react'
import { AlertTriangle, TrendingDown, ShieldCheck, Scale } from 'lucide-react'
import { StatCard, StatGrid } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'

export function InsightKPIs({ kpis }) {
  return (
    <StatGrid>
      <StatCard
        label="Wilayah Konsentrasi Kritis"
        value={kpis?.wilayahKonsentrasi?.persentase || '13,6%'}
        hint={kpis?.wilayahKonsentrasi?.tren || '36,8% kemiskinan terpusat di 2 wilayah'}
        icon={AlertTriangle}
        tone="danger"
        badge={
          <Badge variant="danger" size="xs">
            {kpis?.wilayahKonsentrasi?.status || 'Kritis'}
          </Badge>
        }
      />
      <StatCard
        label="Rasio Kemajuan Tahunan"
        value={kpis?.rasioKemajuan?.laju || '-1,8%'}
        hint={kpis?.rasioKemajuan?.tren || 'Melampaui rata-rata Riau (-1,4%)'}
        icon={TrendingDown}
        tone="success"
        badge={
          <Badge variant="success" size="xs">
            {kpis?.rasioKemajuan?.status || 'Positif'}
          </Badge>
        }
      />
      <StatCard
        label="Cakupan Intervensi Sosial"
        value={kpis?.cakupanIntervensi?.persentase || '88,4%'}
        hint={kpis?.cakupanIntervensi?.tren || '29.800 KPM terverifikasi DTKS 2025'}
        icon={ShieldCheck}
        tone="primary"
        badge={
          <Badge variant="info" size="xs">
            {kpis?.cakupanIntervensi?.status || 'Efektif'}
          </Badge>
        }
      />
      <StatCard
        label="Indeks Disparitas Wilayah"
        value={kpis?.indeksDisparitas?.skor || '0,42'}
        hint={kpis?.indeksDisparitas?.tren || 'Dumai Barat vs Medang Kampai'}
        icon={Scale}
        tone="warning"
        badge={
          <Badge variant="warning" size="xs">
            {kpis?.indeksDisparitas?.status || 'Sedang'}
          </Badge>
        }
      />
    </StatGrid>
  )
}

