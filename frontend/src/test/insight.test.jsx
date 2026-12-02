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

describe('InsightPage (Mockup Figma + Model & Database)', () => {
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

  it('renders header, filters, and 2 highlight cards from backend payload', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Analisis Laporan & Insight')).toBeInTheDocument()
    expect(screen.getByText('Semua Role')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ekspor Insight/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Segarkan/i })).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText(/Fokus Klaster & Prioritas Wilayah/i)).toBeInTheDocument()
      expect(screen.getByText(/Rasio Tenaga Kerja & Pendidikan SD–SMP/i)).toBeInTheDocument()
    })
  })

  it('renders takeaways card and handles send to recommendations', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText(/Kesimpulan & Rekomendasi Utama/i)).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: /Kirim Temuan ke Rekomendasi/i })
      ).toBeEnabled()
    })

    fireEvent.click(screen.getByRole('button', { name: /Kirim Temuan ke Rekomendasi/i }))

    await waitFor(() => {
      expect(screen.getByText(/Tersimpan di Rekomendasi/i)).toBeInTheDocument()
    })
  })

  it('renders trend summary and expands detailed 36 kelurahan view on click', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText(/Ringkasan Tren & Indikator Utama Kota Dumai/i)
      ).toBeInTheDocument()
    })

    const toggleButton = screen.getByRole('button', {
      name: /Lihat Rincian Sektor & 36 Kelurahan/i,
    })
    fireEvent.click(toggleButton)

    await waitFor(() => {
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
      expect(screen.getByText(/Fokus Klaster & Prioritas Wilayah/i)).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Segarkan/i }))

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
