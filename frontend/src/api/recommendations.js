import apiClient from './client'

export const recommendationsApi = {
  getAll: async (params = {}) => {
    const res = await apiClient.get('/recommendations/', { params })
    return res.data
  },

  create: async (data) => {
    const res = await apiClient.post('/recommendations/', data)
    return res.data
  },

  generate: async () => {
    const res = await apiClient.post('/recommendations/generate/', {})
    return res.data
  },

  updateStatus: async (id, status, payload = {}) => {
    const res = await apiClient.patch(`/recommendations/${id}/`, {
      status,
      ...payload,
    })
    return res.data
  },
}
