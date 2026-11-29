
import React from 'react'
import {
  Sparkles,
  AlertTriangle,
  MapPin,
  Info,
  Layers,
  Workflow,
  ChartNoAxesCombined,
  Search,
} from 'lucide-react'

import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function AnalysisNarrativeCard({
  outlier,
  notes = [],
  warnings = [],
}) {
  const kelurahan = Array.isArray(outlier?.kelurahan_tinjau)
    ? outlier.kelurahan_tinjau
    : []

  const flags = Array.isArray(outlier?.flags)
    ? outlier.flags
    : []

  const getName = (item) =>
    item?.nama_sumber ||
    item?.nama_kelurahan ||
    item?.nama_wilayah ||
    item?.kelurahan ||
    'Nama wilayah tidak tersedia'

  const formatIndicator = (value) => {
    if (Array.isArray(value)) {
      return value.map(formatIndicator).join(', ')
    }

    if (typeof value === 'object' && value !== null) {
      return Object.values(value).map(formatIndicator).join(', ')
    }

    const labels = {
      bansos_pbi_jk: 'PBI-JK',
      bansos_pkh: 'PKH',
      bansos_sembako: 'Sembako',
      disabilitas_grand_total: 'Disabilitas',
      pbi_jk: 'PBI-JK',
      pkh: 'PKH',
      sembako: 'Sembako',
    }

    const text = String(value)

    return labels[text] || text.replaceAll('_', ' ')
  }

  const getIndicators = (item) => {
    const entries = Object.entries(item || {})

    const indicatorEntry = entries.find(([key]) =>
      /indikator|fitur|variabel|outlier/i.test(key)
    )

    if (!indicatorEntry) return []

    const value = indicatorEntry[1]

    if (Array.isArray(value)) {
      return value.map(formatIndicator)
    }

    if (typeof value === 'object' && value !== null) {
      return Object.keys(value).map(formatIndicator)
    }

    return String(value)
      .split(',')
      .map((item) => formatIndicator(item.trim()))
      .filter(Boolean)
  }

  const SectionTitle = ({ icon: Icon, children }) => (
    <div className="flex items-center gap-2 mb-2">
      <Icon className="w-4 h-4 text-primary shrink-0" />
      <h4 className="text-xs font-bold text-gray-800">
        {children}
      </h4>
    </div>
  )

  return (
    <Card className="flex flex-col h-full border border-surface-border shadow-soft bg-white">
      <CardContent className="p-5 flex-1">

        {/* HEADER */}
        <div className="flex items-center gap-2 pb-3 mb-4 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>

          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Interpretasi Hasil Analisis
            </h3>

            <p className="text-xs text-gray-500 mt-0.5">
              Penjelasan model, clustering, dan deteksi outlier
            </p>
          </div>
        </div>

        {/* PENJELASAN CLUSTERING */}
        <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
          <SectionTitle icon={Layers}>
            Mengapa Terbentuk Cluster C1 dan C2?
          </SectionTitle>

          <p className="text-xs text-gray-600 leading-relaxed">
            Analisis menggunakan algoritma K-Means dengan parameter
            K = 2. Artinya, model mengelompokkan data kelurahan
            menjadi dua kelompok berdasarkan kemiripan karakteristik
            fitur yang digunakan dalam model.
          </p>

          <div className="mt-3 space-y-2">
            <div className="flex items-start gap-2">
              <Badge variant="info">C1</Badge>
              <p className="text-xs text-gray-600 leading-relaxed">
                Label untuk kelompok pertama yang dibentuk oleh
                algoritma K-Means.
              </p>
            </div>

            <div className="flex items-start gap-2">
              <Badge variant="success">C2</Badge>
              <p className="text-xs text-gray-600 leading-relaxed">
                Label untuk kelompok kedua yang dibentuk oleh
                algoritma K-Means.
              </p>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-blue-100">
            <p className="text-xs text-gray-600 leading-relaxed">
              <strong>Perlu diperhatikan:</strong> C1 dan C2 hanya
              merupakan label kelompok. Label tersebut tidak
              menunjukkan tingkat kemiskinan, kesejahteraan,
              tingkat kebutuhan bantuan, ataupun urutan prioritas.
              Penentuan karakteristik setiap kelompok memerlukan
              pemeriksaan profil nilai fitur masing-masing cluster.
            </p>
          </div>
        </div>

        {/* PROSES MODEL */}
        <div className="mb-4">
          <SectionTitle icon={Workflow}>
            Bagaimana Model Membentuk Kelompok?
          </SectionTitle>

          <div className="space-y-2">
            <div className="flex gap-3 items-start">
              <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-xs font-bold text-gray-600">
                1
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-800">
                  Data indikator dan penduduk
                </p>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Model menggunakan jumlah penduduk serta empat
                  indikator: PBI-JK, PKH, Sembako, dan Disabilitas.
                </p>
              </div>
            </div>

            <div className="flex gap-3 items-start">
              <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-xs font-bold text-gray-600">
                2
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-800">
                  Perhitungan residual
                </p>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Nilai aktual setiap indikator dibandingkan dengan
                  nilai prediksi berdasarkan jumlah penduduk.
                  Residual menunjukkan selisih antara nilai aktual
                  dan nilai prediksi.
                </p>
              </div>
            </div>

            <div className="flex gap-3 items-start">
              <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-xs font-bold text-gray-600">
                3
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-800">
                  Pembentukan fitur residual
                </p>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Model membentuk fitur dari residual PBI-JK,
                  rata-rata residual PKH dan Sembako, serta
                  residual Disabilitas. Fitur kemudian melalui
                  proses standardisasi.
                </p>
              </div>
            </div>

            <div className="flex gap-3 items-start">
              <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-xs font-bold text-gray-600">
                4
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-800">
                  Pengelompokan K-Means
                </p>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Algoritma K-Means mengelompokkan kelurahan
                  berdasarkan kedekatan karakteristik fitur
                  residual menjadi dua cluster.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* OUTLIER */}
        <div className="pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>

            <div className="flex-1">
              <h4 className="text-xs font-bold text-gray-900">
                Deteksi Outlier
              </h4>

              <p className="text-xs text-gray-500">
                Pemeriksaan nilai yang berbeda dari pola distribusi data
              </p>
            </div>

            <Badge variant="warning">
              {kelurahan.length} Kelurahan
            </Badge>
          </div>

          <p className="text-xs text-gray-600 leading-relaxed mb-3">
            Deteksi outlier dilakukan secara terpisah dari proses
            clustering. Tujuannya adalah menemukan nilai indikator
            yang secara statistik berbeda dari pola distribusi
            data kelurahan lainnya.
          </p>

          {/* METODE DETEKSI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
              <p className="text-xs font-bold text-gray-800 mb-1">
                IQR (Interquartile Range)
              </p>

              <p className="text-xs text-gray-500 leading-relaxed">
                Menandai nilai di luar batas bawah Q1 − 1,5 × IQR
                atau batas atas Q3 + 1,5 × IQR.
              </p>
            </div>

            <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
              <p className="text-xs font-bold text-gray-800 mb-1">
                Modified Z-Score
              </p>

              <p className="text-xs text-gray-500 leading-relaxed">
                Mengukur jarak nilai terhadap median menggunakan
                Median Absolute Deviation (MAD). Nilai absolut
                di atas 3,5 ditandai sebagai outlier.
              </p>
            </div>
          </div>

          {/* RINGKASAN FLAG */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="rounded-lg border border-gray-100 p-3">
              <p className="text-lg font-bold text-gray-900">
                {flags.length}
              </p>

              <p className="text-xs text-gray-500">
                Flag outlier
              </p>
            </div>

            <div className="rounded-lg border border-gray-100 p-3">
              <p className="text-lg font-bold text-gray-900">
                {kelurahan.length}
              </p>

              <p className="text-xs text-gray-500">
                Kelurahan unik
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-amber-50/70 border border-amber-100 p-3 mb-3">
            <p className="text-xs text-gray-700 leading-relaxed">
              <strong>Mengapa jumlahnya berbeda?</strong> Satu
              kelurahan dapat memiliki lebih dari satu indikator
              yang terdeteksi sebagai outlier. Karena itu, jumlah
              flag merupakan jumlah temuan statistik, sedangkan
              jumlah kelurahan merupakan wilayah unik setelah
              temuan dikelompokkan berdasarkan wilayah.
            </p>
          </div>

          {/* DAFTAR KELURAHAN */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-gray-500" />

              <span className="text-xs font-bold text-gray-800">
                Kelurahan yang Perlu Ditinjau
              </span>
            </div>
          </div>

          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {kelurahan.length > 0 ? (
              kelurahan.map((item, index) => {
                const indicators = getIndicators(item)

                return (
                  <div
                    key={`${getName(item)}-${index}`}
                    className="flex items-start gap-2.5 p-3 rounded-lg border border-gray-100 hover:border-amber-200 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
                      <MapPin className="w-3.5 h-3.5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-800">
                        {getName(item)}
                      </p>

                      {indicators.length > 0 ? (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {indicators.map((indicator, indicatorIndex) => (
                            <Badge
                              key={`${indicator}-${indicatorIndex}`}
                              variant="warning"
                            >
                              {indicator}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 mt-1">
                          Rincian indikator tidak tersedia dari API.
                        </p>
                      )}
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-xs text-gray-400 text-center py-5">
                Belum ada wilayah yang perlu ditinjau.
              </p>
            )}
          </div>

          <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50/50 p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Info className="w-3.5 h-3.5 text-blue-600" />

              <span className="text-xs font-bold text-gray-800">
                Cara Membaca Hasil Outlier
              </span>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Outlier bukan bukti kesalahan data, bukan bukti
              ketidaktepatan bantuan, dan bukan penetapan wilayah
              prioritas. Hasil ini merupakan sinyal statistik
              untuk mendorong pemeriksaan data dan verifikasi
              lebih lanjut oleh pihak terkait.
            </p>
          </div>
        </div>

        {/* WARNINGS */}
        {warnings.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />

              <span className="text-xs font-bold text-gray-800">
                Peringatan Model
              </span>
            </div>

            <ul className="space-y-1.5">
              {warnings.map((warning, index) => (
                <li
                  key={index}
                  className="text-xs text-gray-500 leading-relaxed"
                >
                  • {warning}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* CATATAN */}
        {notes.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-1.5 mb-2">
              <Info className="w-3.5 h-3.5 text-blue-600" />

              <span className="text-xs font-bold text-gray-800">
                Catatan Analisis
              </span>
            </div>

            <ul className="space-y-1.5">
              {notes.map((note, index) => (
                <li
                  key={index}
                  className="text-xs text-gray-500 leading-relaxed"
                >
                  • {note}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* STATUS ANALISIS */}
        <div className="mt-4 pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-400 leading-relaxed">
            Hasil analisis merupakan keluaran komputasi berdasarkan
            data dan model yang tersedia. Interpretasi dan
            pemanfaatan hasil tetap memerlukan validasi serta
            pertimbangan instansi terkait.
          </p>
        </div>

      </CardContent>
    </Card>
  )
}
