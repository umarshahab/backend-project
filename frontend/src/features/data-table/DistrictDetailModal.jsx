
import React from 'react'
import { MapPin, Database } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'

export function DistrictDetailModal({
  isOpen,
  onClose,
  district,
  columns = [],
  datasetLabel = 'Data Sektoral',
}) {
  if (!district) return null

  const title =
    district.nama_wilayah ||
    district.nama_satuan_pendidikan ||
    district.nama_penyakit ||
    'Detail Data'

  const formatValue = (value) => {
    if (value === null || value === undefined || value === '') {
      return '-'
    }

    if (typeof value === 'number') {
      return value.toLocaleString('id-ID', {
        maximumFractionDigits: 2,
      })
    }

    return String(value)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Detail Data: ${title}`}
      description={`Informasi lengkap dari dataset ${datasetLabel}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Identitas Data */}
        <div className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
          <div className="w-10 h-10 rounded-lg bg-blue-100/70 text-primary flex items-center justify-center shrink-0">
            {district.nama_wilayah ? (
              <MapPin className="w-5 h-5" />
            ) : (
              <Database className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            <h4 className="text-sm font-bold text-gray-900">
              {title}
            </h4>

            <p className="text-2xs text-gray-500">
              {datasetLabel}
            </p>

            {district.kode_wilayah && (
              <p className="text-2xs text-gray-500 mt-0.5">
                Kode Wilayah: {district.kode_wilayah}
              </p>
            )}
          </div>
        </div>

        {/* Seluruh Atribut Dataset */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-700">
              Rincian Data
            </span>

            <span className="text-2xs text-gray-400">
              {columns.length} atribut
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto pr-1">
            {columns.map((column) => (
              <div
                key={column.key}
                className="p-3 bg-white border border-gray-200 rounded-lg min-w-0"
              >
                <span className="text-2xs font-semibold text-gray-500 block mb-1">
                  {column.label}
                </span>

                <span className="text-sm font-semibold text-gray-900 break-words">
                  {formatValue(district[column.key])}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end pt-2 border-t border-gray-100">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  )
}
