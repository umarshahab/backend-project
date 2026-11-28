import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UsersPage } from '@/features/admin/UsersPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('UsersPage (Admin User Management)', () => {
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

  it('renders header, add user button, search input, and role tabs', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <UsersPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Manajemen Pengguna')).toBeInTheDocument()
    expect(screen.getByText('Tambah Pengguna')).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText('Cari nama, email, atau instansi...')
    ).toBeInTheDocument()
    expect(screen.getByText('Semua')).toBeInTheDocument()
    expect(screen.getByText('Admin')).toBeInTheDocument()
    expect(screen.getByText('Operator')).toBeInTheDocument()
    expect(screen.getByText('Viewer')).toBeInTheDocument()
  })

  it('loads and displays user cards from API', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <UsersPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Admin SI TUAH')).toBeInTheDocument()
      expect(screen.getByText('Operator Bappeda')).toBeInTheDocument()
      expect(screen.getByText('Pimpinan Daerah')).toBeInTheDocument()
    })
  })

  it('opens add user modal when clicking Tambah Pengguna', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <UsersPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    const addButton = screen.getByText('Tambah Pengguna')
    fireEvent.click(addButton)

    expect(screen.getByText('Tambah Pengguna Baru')).toBeInTheDocument()
    expect(screen.getByLabelText(/Nama Lengkap & Gelar/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Email Instansi Kedinasan/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Hak Akses \(Role\)/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Instansi \/ OPD/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Jabatan Kedinasan/i)).toBeInTheDocument()
  })
})
