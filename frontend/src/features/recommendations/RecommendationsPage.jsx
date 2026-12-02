
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import {
  RefreshCw,
  Inbox,
  Sparkles,
  X,
  MapPin,
  CalendarDays,
  Building2,
  Target,
  ClipboardList,
  Activity,
  FileText,
} from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { useUIStore } from '@/store/useUIStore'
import { recommendationsApi } from '@/api/recommendations'

import { RecommendationKPIs } from './RecommendationKPIs'
import { RecommendationFilters } from './RecommendationFilters'
import { RecommendationCard } from './RecommendationCard'
import { ApplyPolicyModal } from './ApplyPolicyModal'

export function RecommendationsPage() {
  const queryClient = useQueryClient()
  const { addToast } = useUIStore()

  // Filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPriority, setSelectedPriority] = useState('Semua')
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori')
  const [selectedStatus, setSelectedStatus] = useState('Semua Status')
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Modal states
  const [selectedPolicyForApply, setSelectedPolicyForApply] = useState(null)
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)
  const [selectedRecommendation, setSelectedRecommendation] = useState(null)

  // Query recommendations
  const {
    data,
    refetch,
    isLoading,
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: [
      'recommendations',
      searchQuery,
      selectedPriority,
      selectedCategory,
      selectedStatus,
    ],

    queryFn: () => {
      const params = {
        q: searchQuery,
      }

      if (selectedPriority !== 'Semua') {
        params.prioritas = selectedPriority
      }

      if (selectedCategory !== 'Semua Kategori') {
        params.kategori = selectedCategory
      }

      if (selectedStatus !== 'Semua Status') {
        params.status = selectedStatus
      }

      return recommendationsApi.getAll(params)
    },
    staleTime: 0,
  })

  // Generate recommendations from analysis
  const generateMutation = useMutation({
    mutationFn: recommendationsApi.generate,

    onSuccess: async (result) => {
  await queryClient.invalidateQueries({
    queryKey: ['recommendations'],
  })

  const jumlahDibuat = result?.dibuat || 0
  const jumlahDiperbarui = result?.diperbarui || 0
  const jumlahGagal = result?.kesalahan?.length || 0

  addToast({
    type: result?.success === false ? 'info' : 'success',
    title:
      result?.success === false
        ? 'Generator Selesai dengan Kendala'
        : 'Generator Rekomendasi Berhasil',
    message:
      `${result?.jumlah_rekomendasi || 0} rekomendasi diproses. ` +
      `${jumlahDibuat} baru, ${jumlahDiperbarui} diperbarui. ` +
      `${jumlahGagal} sektor mengalami kendala.`,
      })
    },
  })

  // Update recommendation status
  const statusMutation = useMutation({
    mutationFn: ({ id, status, payload = {} }) =>
      recommendationsApi.updateStatus(id, status, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['recommendations'],
      })
    },
  })

  // Data from API
  const results = data?.results || []

  const summary = data?.summary || {
    total: 0,
    tinggi: 0,
    sedang: 0,
    rendah: 0,
    diterapkan: 0,
    tersimpan: 0,
    diabaikan: 0,
    baru: 0,
  }

  // Generate recommendations
  const handleGenerate = () => {
    generateMutation.mutate()
  }

  // Refresh recommendations
  const handleRefresh = async () => {
    if (isRefreshing || isFetching) return

    setIsRefreshing(true)

    try {
      const result = await refetch()

      if (result.isError) {
        throw result.error
      }

      addToast({
        type: 'success',
        title: 'Rekomendasi Disegarkan',
        message: 'Data rekomendasi berhasil diperbarui.',
      })
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menyegarkan',
        message:
          err?.response?.data?.detail ||
          err?.message ||
          'Terjadi kendala saat memperbarui daftar rekomendasi.',
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Open apply policy modal
  const handleOpenApplyModal = (item) => {
    setSelectedPolicyForApply(item)
    setIsApplyModalOpen(true)
  }

  // Apply policy
  const handleConfirmApply = async (formData) => {
    if (!selectedPolicyForApply) return

    try {
      await statusMutation.mutateAsync({
        id: selectedPolicyForApply.id,
        status: 'diterapkan',
        payload: {
          catatanAksi: [
            formData.instruksi,
            `OPD: ${formData.opd}`,
            `Target: ${formData.targetMulai}`,
            formData.catatan,
          ]
            .filter(Boolean)
            .join(' - '),
        },
      })

      const appliedTitle = selectedPolicyForApply.judul

      setIsApplyModalOpen(false)
      setSelectedPolicyForApply(null)

      addToast({
        type: 'success',
        title: 'Kebijakan Berhasil Diterapkan',
        message: `Rekomendasi "${appliedTitle}" telah diubah menjadi Diterapkan.`,
      })
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menerapkan Kebijakan',
        message:
          err?.response?.data?.detail ||
          'Terjadi kesalahan saat memproses penetapan kebijakan.',
      })
    }
  }

  // Toggle save recommendation
  const handleToggleSave = async (item) => {
    const nextStatus =
      item.status === 'tersimpan' ? 'baru' : 'tersimpan'

    try {
      await statusMutation.mutateAsync({
        id: item.id,
        status: nextStatus,
      })

      addToast({
        type: 'success',
        title:
          nextStatus === 'tersimpan'
            ? 'Rekomendasi Disimpan'
            : 'Dihapus dari Tersimpan',
        message:
          nextStatus === 'tersimpan'
            ? 'Rekomendasi dimasukkan ke daftar pantau.'
            : 'Rekomendasi dikembalikan ke status awal.',
      })
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Memperbarui Status',
        message:
          err?.response?.data?.detail ||
          'Terjadi kendala saat memperbarui status rekomendasi.',
      })
    }
  }

  // Ignore recommendation
  const handleIgnore = async (item) => {
    try {
      await statusMutation.mutateAsync({
        id: item.id,
        status: 'diabaikan',
      })

      addToast({
        type: 'info',
        title: 'Rekomendasi Diabaikan',
        message: 'Rekomendasi berhasil diarsipkan.',
      })
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Mengabaikan',
        message:
          err?.response?.data?.detail ||
          'Terjadi kendala saat mengubah status rekomendasi.',
      })
    }
  }

  // Restore ignored recommendation
  const handleRestore = async (item) => {
    try {
      await statusMutation.mutateAsync({
        id: item.id,
        status: 'baru',
      })

      addToast({
        type: 'success',
        title: 'Rekomendasi Dipulihkan',
        message: 'Rekomendasi telah dikembalikan ke status aktif.',
      })
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Memulihkan',
        message:
          err?.response?.data?.detail ||
          'Terjadi kendala saat memulihkan rekomendasi.',
      })
    }
  }

  // Reset filters
  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedPriority('Semua')
    setSelectedCategory('Semua Kategori')
    setSelectedStatus('Semua Status')
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Rekomendasi Kebijakan"
        subtitle="Rekomendasi tindak lanjut berdasarkan hasil analisis dan deteksi anomali data sektoral Kota Dumai."
        badgeText="Semua Role"
        badgeVariant="neutral"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing || isFetching || generateMutation.isPending}
              loading={isRefreshing}
              leftIcon={isFetching}
            >
              {isRefreshing ? 'Menyegarkan...' : 'Segarkan'}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleGenerate}
              disabled={generateMutation.isPending}
              loading={generateMutation.isPending}
              leftIcon={Sparkles}
            >
              {generateMutation.isPending
                ? 'Memproses Analisis...'
                : 'Generate dari Analisis'}
            </Button>
          </div>
        }
      />

      {/* Generator Information */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-blue-900">
              Rekomendasi Berbasis Analisis Data
            </h3>

            <p className="text-xs text-blue-700 mt-1 leading-relaxed">
              Sistem menghasilkan usulan tindak lanjut berdasarkan
              hasil analisis data sektoral, perhitungan indikator,
              dan deteksi anomali pada data kelurahan. Setiap temuan
              memerlukan verifikasi instansi terkait sebelum
              ditetapkan menjadi kebijakan.
            </p>
          </div>
        </div>
      </div>

      {/* Recommendation KPIs */}
      <RecommendationKPIs summary={summary} />

      {/* Search and Filters */}
      <RecommendationFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedPriority={selectedPriority}
        onPriorityChange={setSelectedPriority}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        onReset={handleResetFilters}
      />

      {/* Loading State */}
      {isLoading && (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-gray-400" />
          <p className="text-sm text-gray-500">
            Mengambil data rekomendasi...
          </p>
        </div>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <div className="bg-white border border-red-200 rounded-xl p-12 text-center">
          <h3 className="text-sm font-semibold text-red-600 mb-2">
            Gagal Mengambil Data
          </h3>

          <p className="text-xs text-gray-500 max-w-md mx-auto mb-4">
            {error?.response?.data?.detail ||
              error?.message ||
              'Terjadi kesalahan saat menghubungkan ke server.'}
          </p>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
          >
            Coba Lagi
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && results.length === 0 && (
        <div className="bg-white border border-gray-200/90 rounded-xl p-12 text-center flex flex-col items-center">
          <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mb-3">
            <Inbox className="w-5 h-5" />
          </div>

          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Belum Ada Rekomendasi
          </h3>

          <p className="text-xs text-gray-500 max-w-sm mb-4">
            Belum ada rekomendasi yang tersimpan. Jalankan generator
            untuk membentuk usulan berdasarkan hasil analisis data.
          </p>

          <Button
            variant="primary"
            size="sm"
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
            loading={generateMutation.isPending}
            leftIcon={Sparkles}
          >
            Generate Rekomendasi
          </Button>

          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs text-gray-500 hover:text-gray-700 mt-3"
          >
            Reset Filter
          </button>
        </div>
      )}

      {/* Recommendation Cards */}
      {!isLoading && !isError && results.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((rec) => (
            <RecommendationCard
              key={rec.id}
              item={rec}
              onView={setSelectedRecommendation}
              onApply={handleOpenApplyModal}
              onToggleSave={handleToggleSave}
              onIgnore={handleIgnore}
              onRestore={handleRestore}
              isUpdating={statusMutation.isPending}
            />
          ))}
        </div>
      )}

      {/* Recommendation Detail Modal */}
      {selectedRecommendation && (
        <RecommendationDetailModal
          recommendation={selectedRecommendation}
          onClose={() => setSelectedRecommendation(null)}
        />
      )}

      {/* Apply Policy Modal */}
      <ApplyPolicyModal
        isOpen={isApplyModalOpen}
        onClose={() => {
          setIsApplyModalOpen(false)
          setSelectedPolicyForApply(null)
        }}
        recommendation={selectedPolicyForApply}
        onConfirmApply={handleConfirmApply}
        isLoading={statusMutation.isPending}
      />
    </div>
  )
}

/**
 * Modal detail rekomendasi.
 * Menggunakan portal agar modal tidak terpengaruh
 * stacking context atau overflow dari parent halaman.
 */
function RecommendationDetailModal({ recommendation, onClose }) {
  const item = recommendation
  const [schoolFilter, setSchoolFilter] = useState('')
  const [jenjangFilter, setJenjangFilter] = useState('Semua')

  const sekolahList = Array.isArray(item.detailSekolah) ? item.detailSekolah : []
  const filteredSekolah = sekolahList.filter((s) => {
    const matchJenjang =
      jenjangFilter === 'Semua' ||
      String(s.jenjang || '').toUpperCase() === jenjangFilter
    const q = schoolFilter.trim().toLowerCase()
    const matchQuery =
      !q ||
      String(s.nama_sekolah || '').toLowerCase().includes(q) ||
      String(s.npsn || '').toLowerCase().includes(q)
    return matchJenjang && matchQuery
  })

  const jumlahSd = sekolahList.filter((s) => String(s.jenjang).toUpperCase() === 'SD').length
  const jumlahSmp = sekolahList.filter((s) => String(s.jenjang).toUpperCase() === 'SMP').length

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    // Mencegah halaman di belakang modal ikut bergulir.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  const details = [
    {
      label: 'Lokasi',
      value: item.lokasi,
      icon: MapPin,
    },
    {
      label: 'Sektor',
      value: item.sektor,
      icon: Building2,
    },
    {
      label: 'Kategori',
      value: item.kategori,
      icon: Activity,
    },
    {
      label: 'Prioritas',
      value: item.prioritas,
      icon: Target,
    },
    {
      label: 'Target Waktu',
      value: item.targetWaktu,
      icon: CalendarDays,
    },
    {
      label: 'OPD Penanggung Jawab',
      value: item.opd,
      icon: Building2,
    },
    {
      label: 'Status',
      value: item.status,
      icon: ClipboardList,
    },
  ]

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recommendation-detail-title"
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-gray-900 opacity-100 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-200 bg-white p-5">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-blue-600">
              <FileText className="h-4 w-4" />
              Detail Rekomendasi Kebijakan
            </div>

            <h2
              id="recommendation-detail-title"
              className="text-lg font-semibold text-gray-900"
            >
              {item.judul || 'Rekomendasi Tanpa Judul'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail rekomendasi"
            className="shrink-0 rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-white p-5">

          {/* Full Description */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-gray-900">
              Uraian dan Hasil Analisis
            </h3>

            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="whitespace-pre-line break-words text-sm leading-7 text-gray-700">
                {item.deskripsi ||
                  'Belum tersedia uraian detail untuk rekomendasi ini.'}
              </p>
            </div>
          </section>

          {/* Daftar Sekolah Terdampak Kerusakan (Infrastruktur SD-SMP) */}
          {sekolahList.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Rincian Sekolah dengan Kerusakan Ruang Kelas ({sekolahList.length} Sekolah)
                  </h3>
                  <p className="text-xs text-gray-500">
                    SD: {jumlahSd} sekolah · SMP: {jumlahSmp} sekolah · Diurutkan dari persentase kerusakan tertinggi
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs">
                    {['Semua', 'SD', 'SMP'].map((j) => (
                      <button
                        key={j}
                        type="button"
                        onClick={() => setJenjangFilter(j)}
                        className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                          jenjangFilter === j
                            ? 'bg-white text-gray-900 shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {j}
                      </button>
                    ))}
                  </div>

                  {sekolahList.length > 5 && (
                    <input
                      type="text"
                      value={schoolFilter}
                      onChange={(e) => setSchoolFilter(e.target.value)}
                      placeholder="Cari nama sekolah / NPSN..."
                      className="h-8 rounded-lg border border-gray-200 px-2.5 text-xs text-gray-700 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div className="max-h-72 overflow-auto rounded-xl border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200 text-left text-xs">
                  <thead className="sticky top-0 bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Sekolah</th>
                      <th className="px-3 py-2.5 font-semibold">Jenjang</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Rusak / Total Ruang</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Rincian (R/S/B)</th>
                      <th className="px-3 py-2.5 text-right font-semibold">% Kerusakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {filteredSekolah.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-4 text-center text-gray-500">
                          Tidak ada sekolah yang cocok dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filteredSekolah.map((sekolah, idx) => {
                        const persen = Number(sekolah.persen_rusak ?? 0)
                        const badgeClass =
                          persen >= 50
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : persen >= 25
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-yellow-50 text-yellow-800 border-yellow-200'

                        return (
                          <tr
                            key={`${sekolah.npsn || sekolah.nama_sekolah}-${idx}`}
                            className="hover:bg-gray-50/70"
                          >
                            <td className="px-3 py-2.5">
                              <div className="font-medium text-gray-900">
                                {sekolah.nama_sekolah || '-'}
                              </div>
                              {sekolah.npsn && (
                                <div className="text-[11px] text-gray-400">
                                  NPSN: {sekolah.npsn}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="inline-flex rounded-md border border-blue-100 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                {sekolah.jenjang || '-'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-medium text-gray-800 tabular-nums">
                              {sekolah.total_ruang_rusak ?? 0} / {sekolah.total_ruang_kelas ?? 0}
                            </td>
                            <td className="px-3 py-2.5 text-right text-gray-600 tabular-nums">
                              {sekolah.rusak_ringan ?? 0} / {sekolah.rusak_sedang ?? 0} / {sekolah.rusak_berat ?? 0}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${badgeClass}`}
                              >
                                {persen.toFixed(2)}%
                              </span>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Metadata */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {details.map((detail) => {
              const Icon = detail.icon

              return (
                <div
                  key={detail.label}
                  className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-3"
                >
                  <div className="rounded-lg bg-gray-100 p-2 text-gray-500">
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">
                      {detail.label}
                    </p>

                    <p className="mt-1 break-words text-sm font-medium text-gray-900">
                      {detail.value || '-'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Impact */}
          {item.dampak && (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-gray-900">
                Dampak yang Diharapkan
              </h3>

              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="whitespace-pre-line text-sm leading-relaxed text-blue-900">
                  {item.dampak}
                </p>
              </div>
            </section>
          )}

          {/* Action Notes */}
          {item.catatanAksi && (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-gray-900">
                Catatan Tindak Lanjut
              </h3>

              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="whitespace-pre-line break-words text-sm leading-relaxed text-gray-700">
                  {item.catatanAksi}
                </p>
              </div>
            </section>
          )}

          {/* Confidence */}
          {item.confidence !== null &&
            item.confidence !== undefined &&
            item.confidence !== '' && (
              <div className="text-xs text-gray-500">
                Tingkat keyakinan analisis: {item.confidence}
              </div>
            )}
        </div>

        {/* Modal Footer */}
        <div className="flex shrink-0 justify-end border-t border-gray-200 bg-white p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
