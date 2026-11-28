import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { LoginPage } from '@/features/auth/LoginPage'
import { useAuthStore } from '@/store/useAuthStore'
import { MOCK_USERS } from '@/mocks/mockData'

describe('LoginPage and Auth flow', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      error: null,
      isLoading: false,
    })
  })

  it('renders login form properly with title and inputs', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    )

    expect(screen.getByText('Login SI TUAH')).toBeInTheDocument()
    expect(screen.getByText('Sistem Informasi Terpadu untuk Analitik dan Hasil')).toBeInTheDocument()
    expect(screen.getByLabelText(/^EMAIL$/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^PASSWORD$/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /LOGIN/i })).toBeInTheDocument()
  })

  it('allows quick mock login filling for admin', async () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    )

    const adminButton = screen.getByRole('button', { name: /admin/i })
    expect(adminButton).toBeInTheDocument()
    fireEvent.click(adminButton)

    const emailInput = screen.getByLabelText(/^EMAIL$/i)
    expect(emailInput.value).toBe(MOCK_USERS[0].email)
  })

  it('toggles password visibility with eye icon', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    )

    const passwordInput = screen.getByLabelText(/^PASSWORD$/i)
    expect(passwordInput).toHaveAttribute('type', 'password')

    const toggleButton = screen.getByLabelText(/Lihat password/i)
    fireEvent.click(toggleButton)

    expect(passwordInput).toHaveAttribute('type', 'text')
  })
})
