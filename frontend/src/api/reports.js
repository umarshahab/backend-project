import apiClient from './client'

export const reportsApi = {
  getAll: async (params = {}) => {
    const res = await apiClient.get('/reports/', { params })
    return res.data
  },
  createReport: async (payload) => {
    const res = await apiClient.post('/reports/', payload)
    return res.data
  },
  getSummary: async () => {
    const res = await apiClient.get('/reports/summary')
    return res.data
  },
  getChart: async (params = {}) => {
    const res = await apiClient.get('/reports/chart', { params })
    return res.data
  },
  downloadReport: async (id, format = 'pdf') => {
    const res = await apiClient.get(`/reports/${id}/download`, {
      params: { format },
      responseType: 'blob',
    })
    return res.data
  },
}
