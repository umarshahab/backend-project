
import apiClient from './client'

const getAnalysisPath = (endpoint) => {
  const baseURL = String(
    apiClient.defaults.baseURL || '/api'
  ).replace(/\/+$/, '')

  // Jika baseURL sudah berakhiran /api, jangan menambahkan /api lagi.
  const prefix = /\/api$/i.test(baseURL) ? '' : '/api'

  return `${prefix}/analysis/${endpoint}/`
}

export const analysisApi = {
  getOverview: async () => {
    const response = await apiClient.get(
      getAnalysisPath('overview')
    )

    return response.data
  },

  getReadiness: async () => {
    const response = await apiClient.get(
      getAnalysisPath('readiness')
    )

    return response.data
  },
}
