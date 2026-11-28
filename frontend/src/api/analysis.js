import apiClient from './client'

export const analysisApi = {
  getOptions: async () => {
    const res = await apiClient.get('/analysis/options')
    return res.data
  },
  runAnalysis: async (payload) => {
    const res = await apiClient.post('/analysis/run', payload)
    return res.data
  },
}
