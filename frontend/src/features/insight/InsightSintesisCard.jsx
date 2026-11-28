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

  const handleSendToRecommendations = async () => {
    try {
      setIsSending(true)
      await recommendationsApi.create({
        prioritas: 'Tinggi',
        kategori: 'Kemiskinan',
        sektor: 'Kependudukan & Ketenagakerjaan',
        lokasi: 'Dumai Barat & Dumai Timur',
        judul: 'Penyelarasan Klaster Kebijakan Sektoral Hasil Sintesis AI',
        deskripsi:
          sintesis?.ringkasan ||
          'Formulasi intervensi padat karya dan perlindungan sosial terpadu berdasarkan analisis spasial lintas sektor 2021–2025.',
        dampak: 'Potensi reduksi disparitas hingga 2,4%',
        targetWaktu: 'Triwulan I 2026',
        opd: 'Dinas Sosial & Disnakertrans Kota Dumai',
        confidence: sintesis?.confidence || '95,4%',
      })

      setIsSent(true)
      addToast({
        type: 'success',
        title: 'Sintesis Diteruskan ke Rekomendasi',
        message: 'Hasil temuan utama berhasil didaftarkan ke modul Rekomendasi Kebijakan AI untuk tindak lanjut eksekutif.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Meneruskan',
        message: 'Terjadi kendala saat meneruskan sintesis kebijakan ke sistem rekomendasi.',
      })
    } finally {
      setIsSending(false)
    }
  }

  const tacticalSteps = sintesis?.rekomendasiTaktis || [
    'Prioritaskan 45% alokasi program bantuan pemberdayaan usaha mikro ke Dumai Barat (fokus Kelurahan Bagan Keladi & Purnama).',
    'Revitalisasi balai latihan kerja maritim terpadu di Dumai Timur bekerja sama dengan asosiasi industri pelabuhan Dumai.',
    'Perketat sinkronisasi berkala data penerima bansos melalui bridging langsung SIDATIN Bappeda setiap semester.',
  ]

  return (
    <Card className="border border-gray-200/90 rounded-xl bg-white shadow-soft">
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-gray-900">
              Sintesis Eksekutif & Narasi Kebijakan AI
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="neutral" size="xs">
              {sintesis?.model || 'AI Policy Engine v2.4'}
            </Badge>
            <Badge variant="success" size="xs">
              Akurasi: {sintesis?.confidence || '95,4%'}
            </Badge>
          </div>
        </div>

        {/* Narrative Box */}
        <div className="rounded-lg border border-slate-200/90 bg-slate-50/60 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 leading-snug">
              {sintesis?.judul ||
                'Sintesis Eksekutif: Disparitas Spasial Kemiskinan & Peluang Intervensi Terarah Kota Dumai'}
            </h3>
            <p className="text-xs text-gray-700 leading-relaxed mt-1.5">
              {sintesis?.ringkasan ||
                'Berdasarkan komparasi data spasial dan korelasi indikator sektoral 2021–2025, Dumai Barat (13,6%) dan Dumai Timur (11,4%) menempati kuadran prioritas tertinggi. Variabel tingkat partisipasi angkatan kerja memiliki korelasi linier positif sangat kuat (r = 0,87) terhadap penurunan kemiskinan, sehingga intervensi program padat karya maritim diestimasikan mampu memotong disparitas hingga 2,4% dalam 12 bulan.'}
            </p>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/70 text-xs">
            <div className="bg-white rounded-md border border-slate-200/80 px-3 py-2">
              <span className="text-2xs text-gray-500 block">Korelasi Tenaga Kerja</span>
              <span className="font-semibold text-gray-900 font-mono text-xs">r = 0,87</span>
            </div>
            <div className="bg-white rounded-md border border-slate-200/80 px-3 py-2">
              <span className="text-2xs text-gray-500 block">Potensi Reduksi</span>
              <span className="font-semibold text-emerald-700 font-mono text-xs">-2,4% dlm 12 Bln</span>
            </div>
            <div className="bg-white rounded-md border border-slate-200/80 px-3 py-2">
              <span className="text-2xs text-gray-500 block">Wilayah Prioritas</span>
              <span className="font-semibold text-gray-900 text-xs">Dumai Barat & Timur</span>
            </div>
          </div>
        </div>

        {/* Tactical Recommendations List */}
        <div className="space-y-2 pt-1">
          <h4 className="text-xs font-semibold text-gray-800">
            Langkah Taktis Intervensi Terarah (Rekomendasi Utama)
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

        {/* Action Footer */}
        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-2xs text-gray-500">
            Sinkronisasi berkala dengan data analitik Diskominfo Kota Dumai
          </span>

          <Button
            variant={isSent ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleSendToRecommendations}
            loading={isSending}
            disabled={isSent}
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
