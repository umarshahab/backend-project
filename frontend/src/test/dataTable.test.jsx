import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DataTablePage } from '@/features/data-table/DataTablePage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('DataTablePage (Tahap 6)', () => {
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

    // Mock URL.createObjectURL and revokeObjectURL
    if (!window.URL.createObjectURL) {
      window.URL.createObjectURL = vi.fn(() => 'blob:mock-url')
      window.URL.revokeObjectURL = vi.fn()
    }
  })

  it('renders header, role badge, export excel button, and summary KPI cards', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataTablePage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Tabel Informasi Sektoral')).toBeInTheDocument()
    expect(screen.getByText('Semua Role')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Export Excel/i })).toBeInTheDocument()

    // KPI cards
    expect(screen.getByText(/Total Penduduk Dumai/i)).toBeInTheDocument()
    expect(screen.getByText(/Total Penduduk Miskin/i)).toBeInTheDocument()
    expect(screen.getByText(/Rata-rata Kemiskinan/i)).toBeInTheDocument()
    expect(screen.getByText(/Kecamatan Terdata/i)).toBeInTheDocument()
  })

  it('renders filter inputs: search, category, year, and page size', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataTablePage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByLabelText(/Pencarian Kecamatan/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Kategori Sektor/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Tahun Data/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Baris per Halaman/i)).toBeInTheDocument()
  })

  it('loads and displays kecamatan rows with Indonesian formatting and priority badges', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataTablePage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Dumai Barat')).toBeInTheDocument()
      expect(screen.getByText('Dumai Timur')).toBeInTheDocument()
      expect(screen.getByText('Dumai Kota')).toBeInTheDocument()
    })

    // Check priority badges
    expect(screen.getByText('Kritis')).toBeInTheDocument()
    expect(screen.getByText('Tinggi')).toBeInTheDocument()
  })

  it('filters rows when typing in the search input', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataTablePage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Dumai Barat')).toBeInTheDocument()
    })

    const searchInput = screen.getByLabelText(/Pencarian Kecamatan/i)
    fireEvent.change(searchInput, { target: { value: 'Medang Kampai' } })

    await waitFor(() => {
      expect(screen.getByText('Medang Kampai')).toBeInTheDocument()
      expect(screen.queryByText('Dumai Barat')).not.toBeInTheDocument()
    })
  })

  it('opens district detail modal when clicking Detail button', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataTablePage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Dumai Barat')).toBeInTheDocument()
    })

    const detailButtons = screen.getAllByRole('button', { name: /Detail/i })
    fireEvent.click(detailButtons[0])

    await waitFor(() => {
      expect(screen.getByText(/Detail Profil Wilayah: Dumai Barat/i)).toBeInTheDocument()
      expect(screen.getByText(/Perkembangan Kemiskinan 5 Tahun Terakhir/i)).toBeInTheDocument()
      expect(screen.getByText(/Rekomendasi Intervensi Kebijakan Terarah/i)).toBeInTheDocument()
    })
  })

  it('triggers refresh animation and displays feedback toast when clicking Segarkan button', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DataTablePage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    const refreshButton = screen.getByRole('button', { name: /Segarkan/i })
    expect(refreshButton).toBeInTheDocument()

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
