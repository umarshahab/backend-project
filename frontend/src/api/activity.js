import apiClient from './client'

export const activityApi = {
  getLogs: async (params = {}) => {
    const res = await apiClient.get('/activity-logs/', { params })
    return res.data
  },
}
