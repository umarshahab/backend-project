import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CategoriesPage } from '@/features/categories/CategoriesPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('CategoriesPage (Tahap 5)', () => {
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

  it('renders header, add button, search input, and status filter tabs', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CategoriesPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Manajemen Kategori Data')).toBeInTheDocument()
    expect(screen.getByText('Tambah Kategori')).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText('Cari kategori atau deskripsi sektor...')
    ).toBeInTheDocument()
    expect(screen.getByText('Semua')).toBeInTheDocument()
    expect(screen.getByText('Aktif')).toBeInTheDocument()
    expect(screen.getByText('Perbaikan')).toBeInTheDocument()
    expect(screen.getByText('Draft')).toBeInTheDocument()
  })

  it('loads and displays category cards from API', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CategoriesPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Kependudukan')).toBeInTheDocument()
      expect(screen.getByText('Ekonomi & Keuangan')).toBeInTheDocument()
      expect(screen.getByText('Kesehatan Sosial')).toBeInTheDocument()
    })
  })

  it('opens add category modal when clicking Tambah Kategori', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CategoriesPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    const addButton = screen.getByText('Tambah Kategori')
    fireEvent.click(addButton)

    expect(screen.getByText('Tambah Kategori Sektoral Baru')).toBeInTheDocument()
    expect(screen.getByLabelText(/Nama Kategori Sektor/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Deskripsi Kategori/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Status Operasional/i)).toBeInTheDocument()
  })
})
