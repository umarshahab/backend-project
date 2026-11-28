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
  const MockLine = React.forwardRef(function MockLine(props, ref) {
    return <div ref={ref} data-testid="mock-trend-chart">Mock Line Chart Canvas</div>
  })
  return {
    Line: MockLine,
  }
})

describe('InsightPage (Tahap 7)', () => {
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

  it('renders header, role badge, filters, and 4 executive KPI cards', async () => {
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

    // 4 Executive KPI Cards
    await waitFor(() => {
      expect(screen.getByText(/Wilayah Konsentrasi Kritis/i)).toBeInTheDocument()
      expect(screen.getByText(/Rasio Kemajuan Tahunan/i)).toBeInTheDocument()
      expect(screen.getByText(/Cakupan Intervensi Sosial/i)).toBeInTheDocument()
      expect(screen.getByText(/Indeks Disparitas Wilayah/i)).toBeInTheDocument()
    })
  })

  it('renders AI executive synthesis narrative card and handles send to recommendations', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText(/Sintesis Eksekutif & Narasi Kebijakan AI/i)
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: /Kirim Temuan ke Rekomendasi/i })
      ).toBeInTheDocument()
    })

    const sendButton = screen.getByRole('button', { name: /Kirim Temuan ke Rekomendasi/i })
    fireEvent.click(sendButton)

    await waitFor(() => {
      expect(
        screen.getByText(/Tersimpan di Rekomendasi/i)
      ).toBeInTheDocument()
    })
  })

  it('renders 5-year trend visualizer and sectoral breakdown cards', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InsightPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText(/Tren Historis 5 Tahun \(2021–2025\): Realisasi vs Target RPJMD/i)
      ).toBeInTheDocument()
      expect(
        screen.getByText(/Temuan Kunci Sektoral & OPD Penanggung Jawab/i)
      ).toBeInTheDocument()
      expect(
        screen.getByText(/Kantong Kemiskinan Terkonsentrasi di Dumai Barat/i)
      ).toBeInTheDocument()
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
