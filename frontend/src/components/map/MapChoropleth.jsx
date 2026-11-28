
import React, { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { formatNumber, formatPercent } from '@/utils/formatters'

// Helper component to adjust bounds automatically
function FitBounds({ geojson }) {
  const map = useMap()

  useEffect(() => {
    if (geojson && map) {
      try {
        const geoLayer = L.geoJSON(geojson)
        const bounds = geoLayer.getBounds()

        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [25, 25],
            maxZoom: 12,
          })
        }
      } catch {
        // Ignore bounds calculation error
      }
    }
  }, [geojson, map])

  return null
}

// Color classification based on social assistance ratio
function getColor(kategori) {
  if (kategori === 'Tinggi') return '#1B5E20'
  if (kategori === 'Sedang') return '#52B774'
  if (kategori === 'Rendah') return '#85D3A0'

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
      fillColor: getColor(stats.kategori),
      weight: 2,
      opacity: 1,
      color: '#FFFFFF',
      fillOpacity: stats.kategori ? 0.85 : 0.35,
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
    const pbi = Number(stats.pbi_jk || 0)
    const pkh = Number(stats.pkh || 0)
    const sembako = Number(stats.sembako || 0)
    const persentase = Number(stats.persentase || 0)

    const kategori = stats.kategori || 'Belum tersedia'

    // Tooltip on hover
    layer.bindTooltip(
      `<div class="p-1">
        <strong class="text-xs text-gray-900 block">
          ${nama}
        </strong>
        <span class="text-[11px] text-gray-600">
          Rasio Penerima Bansos:
          <b class="text-primary">
            ${formatPercent(persentase)}
          </b>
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
          Kecamatan ${nama}
        </h4>

        <div class="space-y-1 text-xs text-gray-600">

          <div class="flex justify-between gap-4">
            <span>Periode Data:</span>
            <strong class="text-gray-800">
              ${selectedYear}
            </strong>
          </div>

          <div class="flex justify-between gap-4">
            <span>Jumlah Penduduk:</span>
            <strong class="text-gray-800">
              ${formatNumber(penduduk)} Jiwa
            </strong>
          </div>

          <div class="border-t my-2 pt-2">
            <strong class="text-gray-800 block mb-1">
              Rincian Bantuan Sosial
            </strong>

            <div class="flex justify-between gap-4">
              <span>PBI-JK:</span>
              <strong class="text-gray-800">
                ${formatNumber(pbi)}
              </strong>
            </div>

            <div class="flex justify-between gap-4">
              <span>PKH:</span>
              <strong class="text-gray-800">
                ${formatNumber(pkh)}
              </strong>
            </div>

            <div class="flex justify-between gap-4">
              <span>Sembako:</span>
              <strong class="text-gray-800">
                ${formatNumber(sembako)}
              </strong>
            </div>
          </div>

          <div class="flex justify-between gap-4 border-t pt-2">
            <span>Akumulasi Penerima Program:</span>
            <strong class="text-rose-600">
              ${formatNumber(totalBansos)}
            </strong>
          </div>

          <div class="flex justify-between gap-4">
            <span>Rasio Penerima Bansos:</span>
            <strong class="text-primary font-bold">
              ${formatPercent(persentase)}
            </strong>
          </div>

          <div class="flex justify-between gap-4 pt-2 border-t">
            <span>Klasifikasi:</span>
            <span class="px-2 py-0.5 rounded text-[10px] font-semibold ${
              kategori === 'Tinggi'
                ? 'bg-emerald-100 text-emerald-800'
                : kategori === 'Sedang'
                  ? 'bg-green-100 text-green-800'
                  : kategori === 'Rendah'
                    ? 'bg-lime-100 text-lime-800'
                    : 'bg-gray-100 text-gray-600'
            }">
              ${kategori}
            </span>
          </div>

          <p class="text-[10px] text-gray-500 border-t pt-2 mt-2">
            Rasio dihitung dari akumulasi PBI-JK, PKH, dan
            sembako dibandingkan jumlah penduduk. Penerima
            antarprogram mungkin tercatat lebih dari satu kali.
            Angka ini bukan persentase penduduk miskin.
          </p>

        </div>
      </div>`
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
