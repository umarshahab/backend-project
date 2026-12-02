import React, { useState } from 'react'
import { Bar } from 'react-chartjs-2'
import { BarChart3 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import '@/components/charts/chartSetup'

const formatNumber = (value, maxDigits = 2) =>
  Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: maxDigits })

export function InsightTrendsChart({
  perbandinganIndikator = [],
  pendidikanSd = {},
  kependudukan = {},
}) {
  const [chartMode, setChartMode] = useState('cluster')

  const sdKecamatan = Array.isArray(pendidikanSd?.kecamatan) ? pendidikanSd.kecamatan : []
  const hasSdData = Boolean(pendidikanSd?.tersedia && sdKecamatan.length > 0)

  const clusterChartData = {
    labels: perbandinganIndikator.map((item) => item.nama),
    datasets: [
      {
        label: 'Rata-rata Cluster C1',
        data: perbandinganIndikator.map((item) => Number(item.rata_rata_c1 || 0)),
        backgroundColor: '#2160A6',
        borderRadius: 6,
      },
      {
        label: 'Rata-rata Cluster C2',
        data: perbandinganIndikator.map((item) => Number(item.rata_rata_c2 || 0)),
        backgroundColor: '#10B981',
        borderRadius: 6,
      },
    ],
  }

  const sdChartData = {
    labels: sdKecamatan.map((item) => item.nama_kecamatan),
    datasets: [
      {
        label: 'Kerusakan Ruang Kelas SD (%)',
        data: sdKecamatan.map((item) => Number(item.persen_rusak || 0)),
        backgroundColor: sdKecamatan.map((item) =>
          item.di_atas_rata_kota ? '#EF4444' : '#0284C7'
        ),
        borderRadius: 6,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          font: { family: "'Inter', sans-serif", size: 11 },
          color: '#374151',
        },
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
    <Card className="border border-gray-200/90 rounded-xl bg-white shadow-soft">
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <div>
              <h2 className="text-sm font-semibold text-gray-900 tracking-tight">
                Komparasi Indikator Model K-Means & Gap Pendidikan SD
              </h2>
              <p className="text-xs text-gray-500">
                Visualisasi langsung dari output model D-Residual K2 dan tabel database Kota Dumai
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setChartMode('cluster')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                chartMode === 'cluster'
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              Profil Klaster C1 vs C2
            </button>
            {hasSdData && (
              <button
                type="button"
                onClick={() => setChartMode('pendidikan')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  chartMode === 'pendidikan'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                Kerusakan SD Kecamatan
              </button>
            )}
          </div>
        </div>

        {/* 2-Column Layout: Chart & Database Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Chart Left (7 Cols) */}
          <div className="lg:col-span-7" style={{ height: 270 }}>
            <Bar
              data={chartMode === 'pendidikan' && hasSdData ? sdChartData : clusterChartData}
              options={chartOptions}
            />
          </div>

          {/* Right Breakdown Table (5 Cols) */}
          <div className="lg:col-span-5 bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-200">
              <span className="text-xs font-semibold text-gray-800">
                {hasSdData ? 'Gap Kerusakan SD per Kecamatan' : 'Perbandingan Rata-Rata Klaster'}
              </span>
              <Badge variant="neutral" size="xs">
                {hasSdData ? `Kota: ${formatNumber(pendidikanSd.persen_rusak_kota)}%` : '36 Kelurahan'}
              </Badge>
            </div>

            <div className="overflow-x-auto">
              {hasSdData ? (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-2xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="pb-2 font-medium">Kecamatan</th>
                      <th className="pb-2 text-right font-medium">Rusak</th>
                      <th className="pb-2 text-right font-medium">Gap Kota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sdKecamatan.map((row) => (
                      <tr key={row.nama_kecamatan} className="hover:bg-white/80 transition-colors">
                        <td className="py-2 font-medium text-gray-900 text-xs">
                          {row.nama_kecamatan}
                        </td>
                        <td className="py-2 text-right font-mono font-semibold text-gray-800 text-xs">
                          {formatNumber(row.persen_rusak)}%
                        </td>
                        <td className="py-2 text-right">
                          <Badge variant={row.di_atas_rata_kota ? 'danger' : 'success'} size="xs">
                            {row.gap_pp > 0 ? '+' : ''}
                            {formatNumber(row.gap_pp)} pp
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-2xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="pb-2 font-medium">Indikator</th>
                      <th className="pb-2 text-right font-medium">C1</th>
                      <th className="pb-2 text-right font-medium">C2</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {perbandinganIndikator.map((row) => (
                      <tr key={row.kolom} className="hover:bg-white/80 transition-colors">
                        <td className="py-2 font-medium text-gray-900 text-xs">{row.nama}</td>
                        <td className="py-2 text-right font-mono text-blue-700 text-xs">
                          {formatNumber(row.rata_rata_c1)}
                        </td>
                        <td className="py-2 text-right font-mono text-emerald-700 text-xs">
                          {formatNumber(row.rata_rata_c2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {kependudukan?.tersedia && (
              <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-2xs text-gray-600">
                <span>Penduduk ({kependudukan.periode_awal} → {kependudukan.periode_akhir}):</span>
                <span className="font-bold text-emerald-700 font-mono">
                  {formatNumber(kependudukan.total_202302, 0)} → {formatNumber(kependudukan.total_202401, 0)} (
                  {kependudukan.perubahan_persen > 0 ? '+' : ''}
                  {formatNumber(kependudukan.perubahan_persen)}%)
                </span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
