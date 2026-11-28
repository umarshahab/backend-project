import React from 'react'
import { MapPin, TrendingDown, CheckCircle2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { HISTORICAL_KECAMATAN_DATA } from '@/mocks/mockData'

export function DistrictDetailModal({
  isOpen,
  onClose,
  district,
}) {
  if (!district) return null

  // Map priority badge variant
  const getBadgeVariant = (prioritas) => {
    switch (prioritas) {
      case 'Kritis':
        return 'danger'
      case 'Tinggi':
        return 'warning'
      case 'Sedang':
        return 'info'
      case 'Rendah':
      default:
        return 'success'
    }
  }

  // Retrieve historical data across years for this district
  const years = ['2021', '2022', '2023', '2024', '2025']
  const history = years.map((yr) => {
    const list = HISTORICAL_KECAMATAN_DATA[yr] || []
    const match = list.find(
      (item) => item.nama.toLowerCase() === district.kecamatan.toLowerCase()
    )
    return {
      year: yr,
      persentase: match ? `${match.persentase.toString().replace('.', ',')}%` : district.persentase,
      miskin: match ? match.miskin.toLocaleString('id-ID') : district.jml_miskin,
    }
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Detail Profil Wilayah: ${district.kecamatan}`}
      description={`Ringkasan indikator kependudukan dan sosio-ekonomi per tahun ${district.tahun}`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        {/* Header stats pill banner */}
        <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-100/70 text-primary flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-gray-900 leading-tight">
                {district.kecamatan}
              </h4>
              <p className="text-2xs text-gray-500">Pemerintah Kota Dumai • Kode Wilayah 14.72</p>
            </div>
          </div>
          <Badge variant={getBadgeVariant(district.prioritas)}>
            Prioritas {district.prioritas}
          </Badge>
        </div>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-white border border-gray-200 rounded-lg text-center">
            <span className="text-2xs font-semibold text-gray-500 uppercase tracking-wide block">
              Jumlah Penduduk
            </span>
            <span className="text-base font-bold text-gray-900 mt-1 block">
              {district.jml_penduduk}
            </span>
            <span className="text-2xs text-gray-400">Jiwa</span>
          </div>

          <div className="p-3 bg-white border border-gray-200 rounded-lg text-center">
            <span className="text-2xs font-semibold text-gray-500 uppercase tracking-wide block">
              Jumlah Miskin
            </span>
            <span className="text-base font-bold text-amber-600 mt-1 block">
              {district.jml_miskin}
            </span>
            <span className="text-2xs text-gray-400">Jiwa</span>
          </div>

          <div className="p-3 bg-white border border-gray-200 rounded-lg text-center">
            <span className="text-2xs font-semibold text-gray-500 uppercase tracking-wide block">
              Persentase
            </span>
            <span className="text-base font-bold text-primary mt-1 block">
              {district.persentase}
            </span>
            <span className="text-2xs text-gray-400">Rasio Populasi</span>
          </div>
        </div>

        {/* Historical Progress (5 Years) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
              Perkembangan Kemiskinan 5 Tahun Terakhir
            </span>
            <span className="text-2xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Tren Menurun
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2 text-center">
            {history.map((h) => (
              <div
                key={h.year}
                className={`p-2 rounded-lg border text-xs ${
                  h.year === String(district.tahun)
                    ? 'bg-blue-50/70 border-primary/40 text-primary font-semibold'
                    : 'bg-gray-50/50 border-gray-200 text-gray-600'
                }`}
              >
                <div className="text-2xs text-gray-400">{h.year}</div>
                <div className="font-bold text-xs mt-0.5">{h.persentase}</div>
                <div className="text-2xs text-gray-500">{h.miskin} jw</div>
              </div>
            ))}
          </div>
        </div>

        {/* Rekomendasi Program Terarah */}
        <div className="bg-slate-50/70 p-3.5 rounded-xl border border-gray-200 space-y-2">
          <span className="text-xs font-semibold text-gray-800 block">
            Rekomendasi Intervensi Kebijakan Terarah:
          </span>
          <div className="space-y-1.5 text-xs text-gray-600">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
              <span>Prioritaskan penyaluran Bantuan Pangan Non-Tunai (BPNT) terintegrasi pada klaster kelurahan rentan {district.kecamatan}.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
              <span>Pemberdayaan program padat karya infrastruktur lingkungan untuk menyerap angkatan kerja setempat.</span>
            </div>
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
