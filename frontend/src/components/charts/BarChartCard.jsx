import React from 'react'
import { Bar } from 'react-chartjs-2'
import './chartSetup'

export function BarChartCard({ labels = [], values = [], height = 220, label = 'Laporan' }) {
  const chartData = {
    labels,
    datasets: [
      {
        label,
        data: values,
        backgroundColor: ['#2160A6', '#10B981', '#F59E0B', '#8B5CF6'],
        borderRadius: 6,
        barPercentage: 0.5,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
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
    <div style={{ height }}>
      <Bar data={chartData} options={options} />
    </div>
  )
}
