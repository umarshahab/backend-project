import React from 'react'
import { Line } from 'react-chartjs-2'
import './chartSetup'

export function AreaTrendChart({ data, height = 260 }) {
  if (!data || !data.years || !data.series) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-400 text-xs">
        Data grafik tren belum tersedia
      </div>
    )
  }

  const hasPercentSeries = data.series.some((item) =>
    String(item.name || '').includes('%')
  )

  const chartData = {
    labels: data.years,
    datasets: data.series.map((item) => ({
      label: item.name,
      data: item.data,
      borderColor: item.color,
      backgroundColor: item.color + '1F', // ~12% opacity for non-stacked area fill
      fill: true,
      tension: 0.35,
      pointRadius: 4,
      pointHoverRadius: 6,
      borderWidth: 2,
    })),
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          boxWidth: 10,
          boxHeight: 10,
          usePointStyle: true,
          font: {
            size: 11,
            family: "'Inter', sans-serif",
          },
          color: '#4B5563',
          padding: 12,
        },
      },
      tooltip: {
        backgroundColor: '#1F2937',
        titleFont: { family: "'Inter', sans-serif", size: 12 },
        bodyFont: { family: "'Inter', sans-serif", size: 11 },
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (context) => {
            const val = Number(context.parsed.y ?? 0).toLocaleString('id-ID', {
              maximumFractionDigits: 2,
            })
            const suffix = String(context.dataset.label || '').includes('%') ? '%' : ''
            return ` ${context.dataset.label}: ${val}${suffix}`
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: { family: "'Inter', sans-serif", size: 11 },
          color: '#6B7280',
        },
      },
      y: {
        stacked: false,
        beginAtZero: true,
        grid: {
          color: '#F1F5F9',
        },
        ticks: {
          font: { family: "'Inter', sans-serif", size: 11 },
          color: '#6B7280',
          callback: (value) =>
            `${value.toLocaleString('id-ID')}${hasPercentSeries ? '%' : ''}`,
        },
      },
    },
  }

  return (
    <div style={{ height }}>
      <Line data={chartData} options={options} />
    </div>
  )
}
