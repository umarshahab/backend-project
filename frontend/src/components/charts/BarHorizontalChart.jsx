import React, { forwardRef } from 'react'
import { Bar } from 'react-chartjs-2'
import './chartSetup'

export const BarHorizontalChart = forwardRef(function BarHorizontalChart(
  {
    labels = [],
    values = [],
    height = 240,
    label = 'Nilai Analitik',
    unit = '',
    units = null,
  },
  ref
) {
  if (labels.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-gray-400 text-xs">
        Belum ada data untuk divisualisasikan
      </div>
    )
  }

  // Generate pleasant blue gradient colors
  const backgroundColors = values.map((val, idx) => {
    const opacity = Math.max(0.42, 1 - idx * 0.08)
    return `rgba(33, 96, 166, ${opacity.toFixed(2)})`
  })

  const chartData = {
    labels,
    datasets: [
      {
        label,
        data: values,
        backgroundColor: backgroundColors,
        borderRadius: 4,
        borderSkipped: false,
        barPercentage: 0.55,
        categoryPercentage: 0.8,
        maxBarThickness: 16,
      },
    ],
  }

  const options = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#1E293B',
        cornerRadius: 6,
        padding: 8,
        titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 11, weight: '600' },
        bodyFont: { family: "'Plus Jakarta Sans', sans-serif", size: 11 },
        callbacks: {
          label: (context) => {
            const rawVal = Number(context.parsed.x ?? 0)
            const formatted = rawVal.toLocaleString('id-ID', {
              maximumFractionDigits: 3,
            })
            const barUnit =
              Array.isArray(units) && units[context.dataIndex] !== undefined
                ? units[context.dataIndex]
                : unit
            return barUnit
              ? ` ${context.dataset.label}: ${formatted} ${barUnit}`
              : ` ${context.dataset.label}: ${formatted}`
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: '#F8FAFC',
        },
        ticks: {
          font: { family: "'Plus Jakarta Sans', sans-serif", size: 10 },
          color: '#94A3B8',
          callback: (val) => val.toLocaleString('id-ID'),
        },
      },
      y: {
        grid: {
          display: false,
        },
        ticks: {
          font: { family: "'Plus Jakarta Sans', sans-serif", size: 11, weight: '500' },
          color: '#475569',
        },
      },
    },
  }

  return (
    <div style={{ height }}>
      <Bar ref={ref} data={chartData} options={options} />
    </div>
  )
})
