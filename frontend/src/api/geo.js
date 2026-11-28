import apiClient from './client'

export const geoApi = {
  getKecamatanGeoJson: async () => {
    try {
      const res = await apiClient.get('/geo/kecamatan')
      return res.data
    } catch {
      // Fallback to static public geojson file
      const basePath = import.meta.env.BASE_URL || '/'
      const cleanBase = basePath.endsWith('/') ? basePath : `${basePath}/`
      const res = await fetch(`${cleanBase}geo/dumai-kecamatan.geojson`)
      if (!res.ok) throw new Error('Gagal memuat GeoJSON kecamatan Dumai')
      return await res.json()
    }
  },
}
