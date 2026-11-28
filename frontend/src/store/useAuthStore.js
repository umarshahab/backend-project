import { create } from 'zustand'
import { authApi } from '@/api/auth'
import { MOCK_USERS } from '@/mocks/mockData'

const getStorage = () => {
  if (typeof window === 'undefined') return null
  return window.sessionStorage || window.localStorage
}

const storedUser = (() => {
  try {
    // Clear any stale legacy localStorage so users are guaranteed to start at login
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem('si_tuah_user')
    }
    const storage = getStorage()
    const raw = storage?.getItem('si_tuah_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
})()

export const useAuthStore = create((set) => ({
  user: storedUser,
  isAuthenticated: Boolean(storedUser),
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const data = await authApi.login({ email, password })
      const storage = getStorage()
      storage?.setItem('si_tuah_user', JSON.stringify(data.user))
      set({ user: data.user, isAuthenticated: true, isLoading: false, error: null })
      return { success: true }
    } catch (err) {
      const detail = err.response?.data?.detail || 'Gagal login. Kredensial tidak valid.'
      set({ isLoading: false, error: detail })
      return { success: false, error: detail }
    }
  },

  logout: async () => {
    try {
      await authApi.logout()
    } catch {
      // Ignore network failure on logout
    } finally {
      const storage = getStorage()
      storage?.removeItem('si_tuah_user')
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem('si_tuah_user')
      }
      set({ user: null, isAuthenticated: false, error: null })
    }
  },

  // Developer/Evaluator convenience: switch mock role instantly
  switchMockRole: (role) => {
    const target = MOCK_USERS.find((u) => u.role === role) || MOCK_USERS[0]
    const storage = getStorage()
    storage?.setItem('si_tuah_user', JSON.stringify(target))
    set({ user: target, isAuthenticated: true })
  },

  clearError: () => set({ error: null }),
}))
