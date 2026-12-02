import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { InsightPage } from '@/features/insight/InsightPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

vi.mock('react-chartjs-2', async () => {
  const React = await import('react')
  const MockBar = React.forwardRef(function MockBar(props, ref) {
    return <div ref={ref} data-testid="mock-insight-bar-chart">Mock Bar Chart Canvas</div>
  })
  const MockLine = React.forwardRef(function MockLine(props, ref) {
    return <div ref={ref} data-testid="mock-trend-chart">Mock Line Chart Canvas</div>
  })
  return {
    Bar: MockBar,
    Line: MockLine,
  }
})

describe('InsightPage (Terintegrasi Model & Database)', () => {
  let queryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    })
    useAuthStore.setState({
      user: MOCK_USERS[0],
      isAuthenticated: true,
    })

    if (!window.URL.createObjectURL) {
      window.URL.createObjectURL = vi.fn(() => 'blob:mock-insight-url')
      window.URL.revokeObjectURL = vi.fn()
    }
  })

  it('renders header, filters, and 4 real KPI cards from backend payload', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Analisis Laporan & Insight Sektoral')).toBeInTheDocument()
    expect(screen.getByText('Semua Role')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ekspor Insight/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Segarkan/i })).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText(/Distribusi Klaster K-Means/i)).toBeInTheDocument()
      expect(screen.getByText(/Kelurahan Outlier \(IQR & MAD\)/i)).toBeInTheDocument()
      expect(screen.getByText(/Kerusakan Ruang Kelas SD/i)).toBeInTheDocument()
      expect(screen.getByText(/Pertumbuhan Penduduk/i)).toBeInTheDocument()
    })
  })

  it('renders synthesis narrative card and handles send to recommendations', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText(/Sintesis Analitik Model & Database Sektoral/i)
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: /Kirim Temuan ke Rekomendasi/i })
      ).toBeEnabled()
    })

    const sendButton = screen.getByRole('button', { name: /Kirim Temuan ke Rekomendasi/i })
    fireEvent.click(sendButton)

    await waitFor(() => {
      expect(
        screen.getByText(/Tersimpan di Rekomendasi/i)
      ).toBeInTheDocument()
    })
  })

  it('renders cluster comparison chart, sector breakdown, and kelurahan table', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText(/Komparasi Indikator Model K-Means & Gap Pendidikan SD/i)
      ).toBeInTheDocument()
      expect(
        screen.getByText(/Temuan Kunci Sektoral & OPD Penanggung Jawab/i)
      ).toBeInTheDocument()
      expect(
        screen.getByText(/Profil Kelurahan Hasil Klastering & Deteksi Outlier/i)
      ).toBeInTheDocument()
      expect(screen.getByText('PURNAMA')).toBeInTheDocument()
    })
  })

  it('triggers animated refresh when clicking Segarkan button', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText(/C1: 11 \| C2: 25/i)).toBeInTheDocument()
    })

    const refreshButton = screen.getByRole('button', { name: /Segarkan/i })
    fireEvent.click(refreshButton)

    await waitFor(() => {
      expect(screen.getByText(/Menyegarkan\.\.\./i)).toBeInTheDocument()
    })

    await waitFor(
      () => {
        expect(screen.getByRole('button', { name: /Segarkan/i })).toBeInTheDocument()
      },
      { timeout: 2000 }
    )
  })
})
