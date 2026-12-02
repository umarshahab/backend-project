import React from 'react'
import { Bar } from 'react-chartjs-2'
import { Card, CardContent } from '@/components/ui/Card'
import '@/components/charts/chartSetup'

const formatNumber = (value, maxDigits = 1) =>
  Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: maxDigits })

export function InsightTrendsChart({
  distribusiCluster = {},
  perbandinganIndikator = [],
  pendidikanSd = {},
  kependudukan = {},
  tenagaKerja = {},
}) {
  const milestones = [
    {
      label: 'Klaster C1 (AI)',
      value: `${distribusiCluster?.C1?.jumlah ?? 0} Kel`,
      sub: `${formatNumber(distribusiCluster?.C1?.persentase ?? 0)}%`,
    },
    {
      label: 'Klaster C2 (AI)',
      value: `${distribusiCluster?.C2?.jumlah ?? 0} Kel`,
      sub: `${formatNumber(distribusiCluster?.C2?.persentase ?? 0)}%`,
    },
    {
      label: 'Tenaga Kerja Bekerja',
      value: tenagaKerja?.tersedia ? `${formatNumber(tenagaKerja.persen_bekerja)}%` : '-',
      sub: '2025',
    },
    {
      label: 'Kerusakan SD–SMP',
      value: pendidikanSd?.tersedia ? `${formatNumber(pendidikanSd.persen_rusak_kota)}%` : '-',
      sub: 'Kota Dumai',
    },
    {
      label: 'Pertumbuhan Penduduk',
      value: kependudukan?.tersedia
        ? `${kependudukan.perubahan_persen > 0 ? '+' : ''}${formatNumber(kependudukan.perubahan_persen, 2)}%`
        : '-',
      sub: '2023–2024',
    },
  ]

  const chartData = {
    labels: perbandinganIndikator.map((item) => item.nama),
    datasets: [
      {
        label: 'Rata-rata C1 (Lebih Tinggi)',
        data: perbandinganIndikator.map((item) => Number(item.rata_rata_c1 || 0)),
        backgroundColor: '#2663a3',
        borderRadius: 6,
      },
      {
        label: 'Rata-rata C2 (Lebih Rendah)',
        data: perbandinganIndikator.map((item) => Number(item.rata_rata_c2 || 0)),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { font: { family: "'Inter', sans-serif", size: 11 }, color: '#374151' },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#F1F5F9' },
        ticks: { font: { family: "'Inter', sans-serif", size: 10 }, color: '#6B7280' },
      },
      x: {
        grid: { display: false },
        ticks: { font: { family: "'Inter', sans-serif", size: 10 }, color: '#4B5563' },
      },
    },
  }

  return (
    <Card className="border border-gray-200/90 rounded-2xl bg-white shadow-2xs">
      <CardContent className="p-5 space-y-5">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-gray-900">
            Ringkasan Tren & Indikator Utama Kota Dumai
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Angka ringkas hasil model AI K-Means serta perhitungan data sektoral Kota Dumai
          </p>
        </div>

        {/* Horizontal Milestone Strip (Sesuai Mockup Figma Insight) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-3 px-2 bg-slate-50/70 rounded-xl border border-gray-100 text-center">
          {milestones.map((m) => (
            <div key={m.label} className="flex flex-col items-center gap-1.5">
              <span className="text-base font-extrabold text-[#2663a3] font-mono">{m.value}</span>
              <span className="w-2 h-2 rounded-full bg-[#2663a3]" />
              <span className="text-[11px] font-semibold text-gray-700 leading-tight">{m.label}</span>
              <span className="text-[10px] text-gray-400">{m.sub}</span>
            </div>
          ))}
        </div>

        {perbandinganIndikator.length > 0 && (
          <div style={{ height: 220 }}>
            <Bar data={chartData} options={chartOptions} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
