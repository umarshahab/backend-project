import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

// Mock react-chartjs-2 to avoid canvas issues in JSDOM
vi.mock('react-chartjs-2', () => ({
  Line: () => <div data-testid="mock-line-chart">Line Chart Mock</div>,
  Bar: () => <div data-testid="mock-bar-chart">Bar Chart Mock</div>,
}))

// Mock react-leaflet to avoid leaflet container issues in JSDOM
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="mock-map">{children}</div>,
  TileLayer: () => <div data-testid="mock-tile" />,
  GeoJSON: () => <div data-testid="mock-geojson" />,
  useMap: () => ({
    fitBounds: vi.fn(),
  }),
}))

describe('Executive Dashboard Page', () => {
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

  it('renders welcome banner and quotes properly', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText(/Selamat Datang/i)).toBeInTheDocument()
    expect(screen.getByText(/Data akurat, kebijakan tepat/i)).toBeInTheDocument()
  })

  it('renders section headers and map component', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Tren Indikator')).toBeInTheDocument()
    expect(screen.getByText('Correlation')).toBeInTheDocument()
    expect(screen.getByText('Peta Sebaran Tingkat Kemiskinan')).toBeInTheDocument()
  })
})
