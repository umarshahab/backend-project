import apiClient from './client'

export const insightsApi = {
  getInsights: async (params = {}) => {
    const res = await apiClient.get('/insights/', { params })
    return res.data
  },
}
