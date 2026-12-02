import React from 'react'
import { Layers, AlertTriangle, School, Users } from 'lucide-react'
import { StatCard, StatGrid } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'

export function InsightKPIs({ kpis }) {
  const klaster = kpis?.klasterKmeans
  const outlier = kpis?.kelurahanOutlier
  const pendidikan = kpis?.pendidikanSd
  const penduduk = kpis?.pertumbuhanPenduduk

  return (
    <StatGrid>
      <StatCard
        label="Distribusi Klaster K-Means"
        value={klaster?.nilai || '-'}
        hint={klaster?.subnilai || 'Menunggu hasil pengelompokan model'}
        icon={Layers}
        tone="primary"
        badge={
          <Badge variant={klaster?.badge || 'info'} size="xs">
            {klaster?.status || 'K-Means K2'}
          </Badge>
        }
      />
      <StatCard
        label="Kelurahan Outlier (IQR & MAD)"
        value={outlier?.nilai || '-'}
        hint={outlier?.subnilai || 'Deteksi nilai ekstrem indikator kelurahan'}
        icon={AlertTriangle}
        tone="warning"
        badge={
          <Badge variant={outlier?.badge || 'warning'} size="xs">
            {outlier?.status || 'Evaluasi'}
          </Badge>
        }
      />
      <StatCard
        label="Kerusakan Ruang Kelas SD"
        value={pendidikan?.nilai || '-'}
        hint={pendidikan?.subnilai || 'Agregat kerusakan sarana SD Kota Dumai'}
        icon={School}
        tone="danger"
        badge={
          <Badge variant={pendidikan?.badge || 'neutral'} size="xs">
            {pendidikan?.status || 'Pendidikan'}
          </Badge>
        }
      />
      <StatCard
        label="Pertumbuhan Penduduk"
        value={penduduk?.nilai || '-'}
        hint={penduduk?.subnilai || 'Perbandingan periode data kependudukan'}
        icon={Users}
        tone="success"
        badge={
          <Badge variant={penduduk?.badge || 'success'} size="xs">
            {penduduk?.status || 'Demografi'}
          </Badge>
        }
      />
    </StatGrid>
  )
}
