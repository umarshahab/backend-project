import apiClient from './client'

export const dataTableApi = {
  getTableData: async (params = {}) => {
    const res = await apiClient.get('/data/table', { params })
    return res.data
  },
  exportExcel: async (params = {}) => {
    const res = await apiClient.get('/data/export', {
      params,
      responseType: 'blob',
    })
    return res.data
  },
}
