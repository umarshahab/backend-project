import apiClient from './client'

export const mlAnalysisApi = {
  getOverview: async () => {
    const response = await apiClient.get('/analysis/overview/')
    return response.data
  },

  getReadiness: async () => {
    const response = await apiClient.get('/analysis/readiness/')
    return response.data
  },
}
