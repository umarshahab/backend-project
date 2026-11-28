import React, { useState, useEffect } from 'react'
import { CheckCircle2, Building2, Calendar, FileText, DollarSign, ShieldAlert } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

export function ApplyPolicyModal({
  isOpen,
  onClose,
  recommendation,
  onConfirmApply,
  isLoading = false,
}) {
  const [instruksi, setInstruksi] = useState('')
  const [opd, setOpd] = useState('')
  const [targetMulai, setTargetMulai] = useState('')
  const [anggaran, setAnggaran] = useState('')
  const [catatan, setCatatan] = useState('')

  useEffect(() => {
    if (recommendation) {
      setInstruksi(
        `Instruksi Walikota Dumai No. ${Math.floor(10 + Math.random() * 89)}/2026 tentang Program Terpadu Kebijakan Sektoral`
      )
      setOpd(recommendation.opd || 'Bappeda & Dinas Terkait Kota Dumai')
      setTargetMulai(recommendation.targetWaktu || 'Triwulan I 2026')
      setAnggaran('Rp 650.000.000 (Alokasi Belanja Program Terarah)')
      setCatatan(
        `Menugaskan pimpinan OPD terkait untuk menyusun kerangka acuan kerja (KAK) selambat-lambatnya 14 hari kerja setelah status kebijakan ini diterapkan.`
      )
    }
  }, [recommendation])

  if (!recommendation) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirmApply({
      instruksi,
      opd,
      targetMulai,
      anggaran,
      catatan,
    })
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Terapkan Rekomendasi Kebijakan AI"
      description="Konfirmasi implementasi rencana aksi dan penerbitan instruksi penugasan perangkat daerah"
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Selected Policy Banner */}
        <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-xl space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-2xs font-bold text-primary uppercase tracking-wider bg-blue-100/80 px-2 py-0.5 rounded">
              {recommendation.kategori || recommendation.sektor}
            </span>
            <Badge variant="danger" size="sm">
              Prioritas {recommendation.prioritas}
            </Badge>
          </div>
          <h4 className="text-sm font-bold text-gray-900 leading-snug">
            {recommendation.judul}
          </h4>
          <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
            {recommendation.deskripsi}
          </p>
        </div>

        {/* Form Fields */}
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Dasar Hukum / Nomor Instruksi Pimpinan
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={instruksi}
                onChange={(e) => setInstruksi(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                OPD Pelaksana Utama
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={opd}
                  onChange={(e) => setOpd(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Target Mulai Pelaksanaan
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={targetMulai}
                  onChange={(e) => setTargetMulai(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary font-mono shadow-2xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Alokasi Anggaran Indikatif
            </label>
            <div className="relative">
              <DollarSign className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={anggaran}
                onChange={(e) => setAnggaran(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary font-mono shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Catatan Instruksi Khusus Pimpinan
            </label>
            <textarea
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full p-2.5 text-xs text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed shadow-2xs"
            />
          </div>
        </div>

        {/* Warning info */}
        <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-amber-50/90 border border-amber-200/80 text-amber-900 text-xs">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span className="leading-snug">
            Status rekomendasi akan diperbarui menjadi <strong className="font-semibold text-amber-950">Diterapkan</strong> dan dicatat ke dalam audit trail riwayat aktivitas pimpinan daerah.
          </span>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
            className="text-xs font-medium px-3.5 py-2 rounded-lg"
          >
            Batal
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={isLoading}
            leftIcon={CheckCircle2}
            className="text-xs font-semibold px-4 py-2 rounded-lg shadow-2xs hover:shadow-xs transition-all duration-150"
          >
            Konfirmasi & Terapkan Kebijakan
          </Button>
        </div>
      </form>
    </Modal>
  )
}
