import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ActivityPage } from '@/features/activity/ActivityPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('ActivityPage (Tahap 8)', () => {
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
      window.URL.createObjectURL = vi.fn(() => 'blob:mock-activity-url')
      window.URL.revokeObjectURL = vi.fn()
    }
  })

  it('renders header, 4 audit KPI cards, and filter toolbar', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ActivityPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Riwayat Aktivitas & Log Audit Sistem')).toBeInTheDocument()
    expect(screen.getByText('Semua Role')).toBeInTheDocument()
    expect(screen.getByText('Total Aktivitas')).toBeInTheDocument()
    expect(screen.getByText('Modifikasi Data')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ekspor Log Audit/i })).toBeInTheDocument()
  })

  it('loads and displays audit timeline grouped by date', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ActivityPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(
      () => {
        expect(screen.getByText('HARI INI')).toBeInTheDocument()
        expect(screen.getByText(/mengunggah berkas sektoral baru/i)).toBeInTheDocument()
        expect(screen.getAllByText(/Audit Log Terverifikasi SPBE/i).length).toBeGreaterThan(0)
      },
      { timeout: 3000 }
    )
  })
})
