import apiClient from './client'

export const activityApi = {
  getLogs: async (params = {}) => {
    const res = await apiClient.get('/activity-logs/', { params })
    return res.data
  },
}

export const systemLogsApi = {
  getLogs: async (params = {}) => {
    const res = await apiClient.get('/system-logs/', { params })
    return res.data
  },
  clearLogs: async () => {
    const res = await apiClient.delete('/system-logs/')
    return res.data
  },
}
