import React, { useState } from 'react'
import { Sparkles, Bookmark, CheckCircle2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { recommendationsApi } from '@/api/recommendations'
import { useUIStore } from '@/store/useUIStore'

export function AnalysisNarrativeCard({
  insights,
  statistics,
  config,
}) {
  const { addToast } = useUIStore()
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)

  const handleSaveRecommendation = async () => {
    try {
      setIsSaving(true)
      await recommendationsApi.create({
        prioritas: 'Tinggi',
        sektor: config.category || 'Kependudukan & Sosial',
        lokasi: 'Dumai Barat & Dumai Timur',
        judul: `Intervensi Berbasis Analisis ${config.method || 'Korelasi'}: ${config.category || 'Kemiskinan'}`,
        deskripsi: insights?.summary || 'Rekomendasi kebijakan diturunkan langsung dari komputasi analitik multivariat.',
      })

      setIsSaved(true)
      addToast({
        type: 'success',
        title: 'Rekomendasi Tersimpan',
        message: 'Temuan analisis berhasil disimpan ke dalam daftar draf rekomendasi kebijakan eksekutif.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Menyimpan',
        message: 'Terjadi kendala saat menyimpan temuan ke sistem rekomendasi.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const defaultSummary = `Analisis metode ${config.method || 'Korelasi Pearson'} menemukan korelasi linier positif yang sangat kuat antara ${config.variableX || 'Tingkat Partisipasi Kerja'} dan ${config.variableY || 'Persentase Kemiskinan'} dengan koefisien r = ${statistics?.correlation || '0,87'} (R² = ${statistics?.rSquared || '0,76'}).`
  const defaultNarrative = `Terdapat disparitas spasial signifikan di mana Dumai Barat (13,6%) dan Dumai Timur (11,4%) menempati kuadran prioritas tertinggi. Intervensi kebijakan terfokus pada perluasan kesempatan kerja formal dan padat karya direkomendasikan untuk menekan disparitas antar-kecamatan.`

  return (
    <Card className="flex flex-col h-full border border-surface-border shadow-soft bg-white">
      <CardContent className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header Bar matching standard card headers */}
          <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900 tracking-tight">
                  Temuan Analitik & Sintesis Kebijakan
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Interpretasi otomatis berbasis indikator SPBE Kota Dumai
                </p>
              </div>
            </div>

            <Badge variant="success">Akurasi 95%</Badge>
          </div>

          {/* Structured Content with uniform text-xs font sizes */}
          <div className="space-y-4">
            {/* Executive Synthesis Callout Box */}
            <div className="p-4 bg-slate-50 border border-gray-200 rounded-xl space-y-2">
              <p className="text-xs font-bold text-gray-900 leading-relaxed">
                {insights?.summary || defaultSummary}
              </p>
              <p className="text-xs text-gray-600 leading-relaxed">
                {insights?.narrative || defaultNarrative}
              </p>
            </div>

            {/* Spatial Priority Focus Tags */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-semibold text-gray-700">Fokus Intervensi:</span>
              <Badge variant="danger">Dumai Barat (13,6%)</Badge>
              <Badge variant="warning">Dumai Timur (11,4%)</Badge>
            </div>
          </div>
        </div>

        {/* Footer Statistics Bar matching CategoryCard */}
        <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs text-gray-400 hidden sm:inline">
            Tersinkronisasi ke Draf Rekomendasi
          </span>
          <Button
            variant={isSaved ? 'secondary' : 'primary'}
            size="sm"
            leftIcon={isSaved ? CheckCircle2 : Bookmark}
            onClick={handleSaveRecommendation}
            loading={isSaving}
            disabled={isSaved}
            className="text-xs"
          >
            {isSaved ? 'Tersimpan di Rekomendasi' : 'Simpan Temuan ke Rekomendasi'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
