import apiClient from './client'

export const authApi = {
  login: async (credentials) => {
    await apiClient.get('/auth/csrf')

    const response = await apiClient.post(
        '/auth/login',
        credentials
    )

    return response.data
},
  logout: async () => {
    const response = await apiClient.post('/auth/logout')
    return response.data
  },
  getCurrentUser: async () => {
    const response = await apiClient.get('/auth/me')
    return response.data
  },
  forgotPassword: async (data) => {
    const response = await apiClient.post('/auth/forgot-password', data)
    return response.data
  },
}
