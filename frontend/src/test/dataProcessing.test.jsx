import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DataProcessingPage } from '@/features/data-processing/DataProcessingPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('DataProcessingPage (Tahap 5)', () => {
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
      user: MOCK_USERS[0], // Admin
      isAuthenticated: true,
    })
  })

  it('renders header, SIDATIN sync button for admin, and dropzone', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataProcessingPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Pengolahan Data Sektoral')).toBeInTheDocument()
    expect(screen.getByText('Sinkronisasi SIDATIN')).toBeInTheDocument()
    expect(screen.getByText('Unggah Berkas Sektoral')).toBeInTheDocument()
    expect(screen.getByText(/Mendukung format .csv, .xls, .xlsx hingga 15MB/i)).toBeInTheDocument()
  })

  it('renders processing queue, data preview, and match report after query resolve', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataProcessingPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    // Wait for queue items to load from MSW
    await waitFor(() => {
      expect(screen.getByText('Riwayat & Antrean Pemrosesan')).toBeInTheDocument()
    })

    // Check dataset preview header and rows
    await waitFor(() => {
      expect(screen.getByText('Pratinjau Data Sampel (5 Baris Pertama)')).toBeInTheDocument()
    })

    // Check schema matching report
    await waitFor(() => {
      expect(screen.getByText('Laporan Pencocokan Skema Data')).toBeInTheDocument()
      expect(screen.getByText('Kolom Cocok')).toBeInTheDocument()
      expect(screen.getByText('Baris Valid')).toBeInTheDocument()
      expect(screen.getByText('Baris Ditolak')).toBeInTheDocument()
    })
  })
})
