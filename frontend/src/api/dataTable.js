import apiClient from './client'

export const dataTableApi = {
  getDatasets: async (params = {}) => {
    const res = await apiClient.get('/data/datasets/', { params })
    return res.data
  },

  getTableData: async (params = {}) => {
    const res = await apiClient.get('/data/table/', { params })
    return res.data
  },

  exportExcel: async (params = {}) => {
    const res = await apiClient.get('/data/export/', {
      params,
      responseType: 'blob',
    })

    return res.data
  },
}
