import React from 'react'
import { Line } from 'react-chartjs-2'
import './chartSetup'

export function MiniLineChart({ labels = [], values = [], color = '#10B981', height = 45 }) {
  const chartData = {
    labels,
    datasets: [
      {
        data: values,
        borderColor: color,
        borderWidth: 2,
        backgroundColor: color + '20',
        fill: true,
        tension: 0.3,
        pointRadius: 2,
        pointHoverRadius: 4,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    scales: {
      x: { display: false },
      y: { display: false },
    },
  }

  return (
    <div style={{ height }}>
      <Line data={chartData} options={options} />
    </div>
  )
}
