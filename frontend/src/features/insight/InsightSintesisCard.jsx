import React, { useState } from 'react'
import { Sparkles, CheckCircle2, Bookmark, ArrowRight } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useUIStore } from '@/store/useUIStore'
import { recommendationsApi } from '@/api/recommendations'

export function InsightSintesisCard({ sintesis }) {
  const { addToast } = useUIStore()
  const [isSending, setIsSending] = useState(false)
  const [isSent, setIsSent] = useState(false)

  const metrikUtama = Array.isArray(sintesis?.metrikUtama) ? sintesis.metrikUtama : []
  const tacticalSteps = Array.isArray(sintesis?.rekomendasiTaktis)
    ? sintesis.rekomendasiTaktis
    : []

  const handleSendToRecommendations = async () => {
    if (!sintesis?.ringkasan) return

    try {
      setIsSending(true)
      await recommendationsApi.create({
        prioritas: 'Tinggi',
        kategori: 'Sosial',
        sektor: 'Lintas Sektor (K-Means & Sektoral)',
        lokasi: sintesis?.lokasiUtama || 'Kota Dumai',
        judul: sintesis?.judul || 'Sintesis Analitik Lintas Sektor Kota Dumai',
        deskripsi: sintesis.ringkasan,
        dampak: metrikUtama.map((item) => `${item.label}: ${item.nilai}`).join(' | '),
        targetWaktu: 'Triwulan Berjalan',
        opd: 'Bappeda & OPD Terkait Kota Dumai',
        confidence: sintesis?.statusModel || 'ANALITIS_BERSYARAT',
        sumberAnalisis: 'INSIGHT_KMEANS_SEKTORAL',
      })

      setIsSent(true)
      addToast({
        type: 'success',
        title: 'Sintesis Diteruskan ke Rekomendasi',
        message: 'Hasil temuan model dan database berhasil disimpan ke modul Rekomendasi.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Meneruskan',
        message: 'Terjadi kendala saat menyimpan sintesis insight ke database rekomendasi.',
      })
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Card className="border border-gray-200/90 rounded-xl bg-white shadow-soft">
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-gray-900">
              Sintesis Analitik Model & Database Sektoral
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral" size="xs">
              {sintesis?.model || 'D_RESIDUAL_PENDUDUK'}
            </Badge>
            <Badge variant="info" size="xs">
              {sintesis?.statusAnalisis || 'USULAN_BELUM_DIVALIDASI_INSTANSI'}
            </Badge>
          </div>
        </div>

        {/* Narrative Box */}
        <div className="rounded-lg border border-slate-200/90 bg-slate-50/60 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 leading-snug">
              {sintesis?.judul || 'Memuat sintesis analitik dari model dan database...'}
            </h3>
            <p className="text-xs text-gray-700 leading-relaxed mt-1.5">
              {sintesis?.ringkasan || 'Menghubungkan data kelurahan dan sektoral Kota Dumai.'}
            </p>
          </div>

          {metrikUtama.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/70 text-xs">
              {metrikUtama.map((item, idx) => (
                <div key={idx} className="bg-white rounded-md border border-slate-200/80 px-3 py-2">
                  <span className="text-2xs text-gray-500 block">{item.label}</span>
                  <span className="font-semibold text-gray-900 font-mono text-xs">{item.nilai}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tactical Recommendations List */}
        {tacticalSteps.length > 0 && (
          <div className="space-y-2 pt-1">
            <h4 className="text-xs font-semibold text-gray-800">
              Langkah Verifikasi & Tindak Lanjut Disarankan
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {tacticalSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-gray-50/70 border border-gray-200/80 flex items-start gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-blue-50 text-primary font-semibold font-mono text-2xs flex items-center justify-center shrink-0 mt-0.5 border border-blue-200">
                    {idx + 1}
                  </span>
                  <p className="text-xs text-gray-700 leading-relaxed">
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Footer */}
        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-2xs text-gray-500">
            Status model: {sintesis?.statusModel || 'ANALITIS_BERSYARAT_BUKAN_OPERASIONAL'}
          </span>

          <Button
            variant={isSent ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleSendToRecommendations}
            loading={isSending}
            disabled={isSent || !sintesis?.ringkasan}
            className="text-xs shrink-0"
            leftIcon={isSent ? CheckCircle2 : Bookmark}
            rightIcon={!isSent ? ArrowRight : null}
          >
            {isSent ? 'Tersimpan di Rekomendasi' : 'Kirim Temuan ke Rekomendasi'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
