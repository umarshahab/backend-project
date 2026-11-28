import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AnalysisPage } from '@/features/analysis/AnalysisPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

vi.mock('react-chartjs-2', async () => {
  const React = await import('react')
  const MockBar = React.forwardRef(function MockBar(props, ref) {
    return <div ref={ref} data-testid="mock-chart">Mock Chart Canvas</div>
  })
  const MockLine = React.forwardRef(function MockLine(props, ref) {
    return <div ref={ref} data-testid="mock-chart">Mock Chart Canvas</div>
  })

  return {
    Bar: MockBar,
    Line: MockLine,
  }
})

describe('AnalysisPage (Tahap 6)', () => {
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
  })

  it('renders header, role badge, and multivariate configuration form', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AnalysisPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Analisis Data Sektoral')).toBeInTheDocument()
    expect(screen.getByText('Admin & Operator')).toBeInTheDocument()
    expect(
      screen.getByText('Konfigurasi Parameter Analisis Sektoral')
    ).toBeInTheDocument()

    // Form inputs
    expect(screen.getByLabelText(/Kategori Sektor/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Dataset Sumber/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Metode Analisis/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Variabel X/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Variabel Y/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Jalankan Analisis/i })).toBeInTheDocument()
  })

  it('renders 4 statistical metrics cards with values and badges', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AnalysisPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText(/Koefisien Korelasi/i)).toBeInTheDocument()
      expect(screen.getByText(/Koefisien Determinasi/i)).toBeInTheDocument()
      expect(screen.getByText(/Standar Deviasi/i)).toBeInTheDocument()
      expect(screen.getByText(/Nilai Rata-rata/i)).toBeInTheDocument()
    })
  })

  it('renders visualizer and narrative finding card with recommendation action', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AnalysisPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText(/Visualisasi Distribusi Spasial Antar Kecamatan/i)
      ).toBeInTheDocument()
      expect(
        screen.getByText(/Temuan Analitik & Sintesis Kebijakan/i)
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: /Simpan Temuan ke Rekomendasi/i })
      ).toBeInTheDocument()
    })

    const saveButton = screen.getByRole('button', { name: /Simpan Temuan ke Rekomendasi/i })
    fireEvent.click(saveButton)

    await waitFor(() => {
      expect(
        screen.getByText(/Tersimpan di Rekomendasi/i)
      ).toBeInTheDocument()
    })
  })
})
