
import apiClient from './client'

export const dashboardApi = {
  getSummary: async () => {
    const res = await apiClient.get('/dashboard/summary')
    return res.data
  },

  getTrend: async () => {
    const res = await apiClient.get('/dashboard/trend')
    return res.data
  },

  getCorrelation: async () => {
    const res = await apiClient.get('/dashboard/correlation')
    return res.data
  },

  getTopInsight: async () => {
    const res = await apiClient.get('/dashboard/top-insight')
    return res.data
  },

  getRecommendations: async () => {
    const res = await apiClient.get('/dashboard/recommendations')
    return res.data
  },

  getMapData: async (params = {}) => {
    const res = await apiClient.get('/dashboard/map', { params })
    return res.data
  },
}
