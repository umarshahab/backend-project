import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RecommendationsPage } from '@/features/recommendations/RecommendationsPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('RecommendationsPage (Tahap 7)', () => {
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

  it('renders header, role badge, priority summary KPI cards, and filter bar', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RecommendationsPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Rekomendasi Kebijakan AI')).toBeInTheDocument()
    expect(screen.getByText('Semua Role')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Segarkan/i })).toBeInTheDocument()

    // 4 Priority Summary KPI Cards
    await waitFor(
      () => {
        expect(screen.getByText(/Total Rekomendasi/i)).toBeInTheDocument()
        expect(screen.getAllByText(/Prioritas Tinggi/i)[0]).toBeInTheDocument()
        expect(screen.getAllByText(/Prioritas Sedang/i)[0]).toBeInTheDocument()
        expect(screen.getAllByText(/Prioritas Rendah/i)[0]).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    // Filter controls
    expect(screen.getByLabelText(/Pencarian Rekomendasi/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Filter Prioritas Rekomendasi/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Filter Kategori Rekomendasi/i)).toBeInTheDocument()
  })

  it('loads and displays policy recommendation cards with metadata and action buttons', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RecommendationsPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(
      () => {
        expect(
          screen.getByText(/Penyelarasan Bansos Sektoral Mikro/i)
        ).toBeInTheDocument()
        expect(
          screen.getByText(/Inkubasi Ketenagakerjaan Maritim/i)
        ).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    // Buttons on cards
    const applyButtons = screen.getAllByRole('button', { name: /Terapkan Kebijakan/i })
    expect(applyButtons.length).toBeGreaterThan(0)
  })

  it('filters policy cards when typing in the search input', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RecommendationsPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(
      () => {
        expect(
          screen.getByText(/Penyelarasan Bansos Sektoral Mikro/i)
        ).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const searchInput = screen.getByLabelText(/Pencarian Rekomendasi/i)
    fireEvent.change(searchInput, { target: { value: 'Air Bersih' } })

    await waitFor(
      () => {
        expect(
          screen.getByText(/Ekspansi Jaringan Perpipaan Air Bersih Komunal Pesisir/i)
        ).toBeInTheDocument()
        expect(
          screen.queryByText(/Penyelarasan Bansos Sektoral Mikro/i)
        ).not.toBeInTheDocument()
      },
      { timeout: 3000 }
    )
  })

  it('opens modal and applies policy when clicking Terapkan Kebijakan', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RecommendationsPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(
      () => {
        expect(
          screen.getByText(/Penyelarasan Bansos Sektoral Mikro/i)
        ).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const applyButtons = screen.getAllByRole('button', { name: /Terapkan Kebijakan/i })
    fireEvent.click(applyButtons[0])

    await waitFor(
      () => {
        expect(
          screen.getByText(/Terapkan Rekomendasi Kebijakan AI/i)
        ).toBeInTheDocument()
        expect(
          screen.getByRole('button', { name: /Konfirmasi & Terapkan Kebijakan/i })
        ).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const confirmButton = screen.getByRole('button', { name: /Konfirmasi & Terapkan Kebijakan/i })
    fireEvent.click(confirmButton)

    await waitFor(
      () => {
        expect(
          screen.queryByText(/Terapkan Rekomendasi Kebijakan AI/i)
        ).not.toBeInTheDocument()
      },
      { timeout: 3000 }
    )
  })
})
