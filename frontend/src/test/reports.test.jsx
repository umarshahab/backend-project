import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('ReportsPage (Tahap 8)', () => {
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
      window.URL.createObjectURL = vi.fn(() => 'blob:mock-report-url')
      window.URL.revokeObjectURL = vi.fn()
    }
  })

  it('renders header, 4 executive KPI cards, and report generator form', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ReportsPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Laporan & Dokumen Kebijakan Sektoral')).toBeInTheDocument()
    expect(screen.getByText('Semua Role')).toBeInTheDocument()
    expect(screen.getByText('Generator Laporan Eksekutif Baru')).toBeInTheDocument()
    expect(screen.getByText('Total Laporan Terbit')).toBeInTheDocument()
    expect(screen.getByText('Format PDF Eksekutif')).toBeInTheDocument()
  })

  it('loads and displays list of reports with preview and download actions', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ReportsPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Laporan Kemiskinan Kota Dumai 2025')).toBeInTheDocument()
      expect(screen.getByText('Rekap Pendidikan Tahunan Dumai Barat')).toBeInTheDocument()
    })

    const previewButtons = screen.getAllByRole('button', { name: /Pratinjau/i })
    expect(previewButtons.length).toBeGreaterThan(0)
    fireEvent.click(previewButtons[0])

    await waitFor(() => {
      expect(screen.getByText(/Pratinjau Lembar Dokumen Resmi Diskominfo Dumai/i)).toBeInTheDocument()
      expect(screen.getByText(/Drs. H. KHAIRIL ANWAR, M.Si/i)).toBeInTheDocument()
    })
  })
})
