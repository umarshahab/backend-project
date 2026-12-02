
import React, { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { formatNumber, formatPercent } from '@/utils/formatters'

// Helper component to adjust bounds automatically and handle CSS entrance resize
function FitBounds({ geojson }) {
  const map = useMap()

  useEffect(() => {
    if (!map) return

    const syncView = () => {
      try {
        map.invalidateSize()
        if (geojson) {
          const geoLayer = L.geoJSON(geojson)
          const bounds = geoLayer.getBounds()
          if (bounds.isValid()) {
            map.fitBounds(bounds, {
              padding: [25, 25],
              maxZoom: 12,
            })
          }
        }
      } catch {
        // Ignore bounds calculation error
      }
    }

    syncView()
    const timer = setTimeout(syncView, 350)
    return () => clearTimeout(timer)
  }, [geojson, map])

  return null
}

// Color classification based on WSM priority / social assistance ratio
function getColor(kategori, prioritas) {
  if (kategori === 'Tinggi' || kategori === 'Rasio tinggi' || prioritas === 1 || prioritas === 2) {
    return '#15803d'
  }
  if (kategori === 'Sedang' || (prioritas >= 3 && prioritas <= 5)) {
    return '#4ade80'
  }
  if (kategori === 'Rendah' || kategori === 'Rasio rendah' || prioritas >= 6) {
    return '#bbf7d0'
  }

  return '#CBD5E1'
}

export function MapChoropleth({
  geojson,
  wilayahData = [],
  selectedYear = '2025',
  height = '480px',
  onSelectKecamatan,
}) {
  const geoJsonRef = useRef(null)

  // Map subdistrict statistics by ID / name
  const dataMap = {}

  wilayahData.forEach((w) => {
    const key = (w.id || w.nama || '')
      .toLowerCase()
      .replace(/\s+/g, '-')

    if (key) {
      dataMap[key] = w
    }

    if (w.nama) {
      dataMap[w.nama.toLowerCase()] = w
      dataMap[w.nama.toLowerCase().replace(/\s+/g, '-')] = w
    }
  })

  // Get statistics for each GeoJSON feature
  const getFeatureStats = (feature) => {
    const properties = feature.properties || {}

    const key1 = (properties.id || '').toLowerCase()
    const key2 = (properties.name || '').toLowerCase()
    const key3 = (properties.name || '')
      .toLowerCase()
      .replace(/\s+/g, '-')

    return (
      dataMap[key1] ||
      dataMap[key2] ||
      dataMap[key3] ||
      {}
    )
  }

  // Styling each kecamatan area
  const styleFeature = (feature) => {
    const stats = getFeatureStats(feature)

    return {
      fillColor: getColor(stats.kategori, stats.prioritas),
      weight: 2,
      opacity: 1,
      color: '#FFFFFF',
      fillOpacity: stats.kategori || stats.prioritas ? 0.85 : 0.35,
    }
  }

  // Tooltip and popup for each kecamatan
  const onEachFeature = (feature, layer) => {
    const properties = feature.properties || {}
    const stats = getFeatureStats(feature)

    const nama =
      stats.nama ||
      properties.name ||
      'Kecamatan Dumai'

    const penduduk = Number(stats.penduduk || 0)
    const totalBansos = Number(stats.total_bansos || 0)
    const persentase = Number(stats.persentase || 0)
    const skorWsm = Number(stats.skor_wsm || 0)
    const prioritas = stats.prioritas || '-'
    const belumBekerja = Number(stats.persen_belum_bekerja || 0)
    const rusakSdSmp = Number(stats.persen_rusak_sd_smp || 0)

    const kategori = stats.kategori || 'Belum tersedia'

    // Tooltip on hover
    layer.bindTooltip(
      `<div class="p-1">
        <strong class="text-xs text-gray-900 block">
          #${prioritas} ${nama}
        </strong>
        <span class="text-[11px] text-gray-600 block">
          Skor WSM: <b class="text-primary">${skorWsm.toFixed(1)}</b> • Bansos: <b>${formatPercent(persentase)}</b>
        </span>
      </div>`,
      {
        sticky: true,
        className: 'leaflet-tooltip-custom',
      }
    )

    // Popup on click
    layer.bindPopup(
      `<div class="p-2 font-sans">
        <h4 class="text-sm font-bold text-gray-900 border-b pb-1 mb-2">
          Kecamatan ${nama} (#${prioritas} WSM)
        </h4>

        <div class="space-y-1 text-xs text-gray-600">
          <div class="flex justify-between gap-4">
            <span>Periode Data:</span>
            <strong class="text-gray-800">${selectedYear}</strong>
          </div>
          <div class="flex justify-between gap-4">
            <span>Skor Prioritas WSM:</span>
            <strong class="text-primary">${skorWsm.toFixed(2)} (${kategori})</strong>
          </div>
          <div class="flex justify-between gap-4">
            <span>Jumlah Penduduk:</span>
            <strong class="text-gray-800">${formatNumber(penduduk)} Jiwa</strong>
          </div>
          <div class="flex justify-between gap-4">
            <span>Rasio Penerima Bansos:</span>
            <strong class="text-gray-800">${formatPercent(persentase)} (${formatNumber(totalBansos)})</strong>
          </div>
          <div class="flex justify-between gap-4">
            <span>Belum/Tidak Bekerja:</span>
            <strong class="text-gray-800">${formatPercent(belumBekerja)}</strong>
          </div>
          <div class="flex justify-between gap-4">
            <span>Kerusakan SD–SMP:</span>
            <strong class="text-gray-800">${formatPercent(rusakSdSmp)}</strong>
          </div>
        </div>
      </div>`,
      {
        maxWidth: 280,
        className: 'leaflet-popup-custom',
      }
    )

    // Map interactions
    layer.on({
      mouseover: (e) => {
        const currentLayer = e.target

        currentLayer.setStyle({
          weight: 3,
          color: '#2160A6',
          fillOpacity: 0.95,
        })

        currentLayer.bringToFront()
      },

      mouseout: (e) => {
        if (geoJsonRef.current) {
          geoJsonRef.current.resetStyle(e.target)
        }
      },

      click: () => {
        if (onSelectKecamatan) {
          onSelectKecamatan(stats)
        }
      },
    })
  }

  // Dumai city center coordinates
  const dumaiCenter = [1.67, 101.44]

  return (
    <div
      style={{
        height,
        width: '100%',
      }}
      className="rounded-xl overflow-hidden relative shadow-inner"
      data-lenis-prevent
    >
      <MapContainer
        center={dumaiCenter}
        zoom={10}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
        className="w-full h-full z-10"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        {geojson && (
          <>
            <GeoJSON
              key={`${selectedYear}-${wilayahData.length}`}
              ref={geoJsonRef}
              data={geojson}
              style={styleFeature}
              onEachFeature={onEachFeature}
            />

            <FitBounds geojson={geojson} />
          </>
        )}
      </MapContainer>
    </div>
  )
}
