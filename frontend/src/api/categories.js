import apiClient from './client'

export const categoriesApi = {
  getAll: async () => {
    const res = await apiClient.get('/categories/')
    return res.data
  },
  create: async (payload) => {
    const res = await apiClient.post('/categories/', payload)
    return res.data
  },
  update: async (id, payload) => {
    const res = await apiClient.patch(`/categories/${id}/`, payload)
    return res.data
  },
  delete: async (id) => {
    const res = await apiClient.delete(`/categories/${id}/`)
    return res.data
  },
}
