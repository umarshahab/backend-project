import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Inbox } from 'lucide-react'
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

  // Filter States
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPriority, setSelectedPriority] = useState('Semua')
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori')
  const [selectedStatus, setSelectedStatus] = useState('Semua Status')
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Modal State for Applying Policy
  const [selectedPolicyForApply, setSelectedPolicyForApply] = useState(null)
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)

  // Query Recommendations List from API
  const { data, refetch } = useQuery({
    queryKey: ['recommendations', searchQuery, selectedPriority, selectedCategory, selectedStatus],
    queryFn: () =>
      recommendationsApi.getAll({
        q: searchQuery,
        prioritas: selectedPriority,
        kategori: selectedCategory,
        status: selectedStatus,
      }),
  })

  // Mutation for Updating Policy Status
  const statusMutation = useMutation({
    mutationFn: ({ id, status, payload }) =>
      recommendationsApi.updateStatus(id, status, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] })
    },
  })

  // Refresh handler with guaranteed visible animation
  const handleRefresh = async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    const startTime = Date.now()
    try {
      await refetch()
      const elapsed = Date.now() - startTime
      if (elapsed < 650) {
        await new Promise((resolve) => setTimeout(resolve, 650 - elapsed))
      }
      addToast({
        type: 'success',
        title: 'Rekomendasi Disegarkan',
        message: 'Daftar formulasi rekomendasi kebijakan AI berhasil diperbarui.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Menyegarkan',
        message: 'Terjadi kendala saat memperbarui daftar rekomendasi.',
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Handle open apply modal
  const handleOpenApplyModal = (item) => {
    setSelectedPolicyForApply(item)
    setIsApplyModalOpen(true)
  }

  // Confirm applying policy
  const handleConfirmApply = async (formData) => {
    if (!selectedPolicyForApply) return
    try {
      await statusMutation.mutateAsync({
        id: selectedPolicyForApply.id,
        status: 'diterapkan',
        payload: {
          catatanAksi: `${formData.instruksi} - OPD: ${formData.opd}. Target: ${formData.targetMulai}. ${formData.catatan}`,
          tanggalDiterapkan: new Date().toISOString(),
        },
      })

      setIsApplyModalOpen(false)
      setSelectedPolicyForApply(null)

      addToast({
        type: 'success',
        title: 'Kebijakan Berhasil Diterapkan',
        message: `Rekomendasi "${selectedPolicyForApply.judul}" telah dialihkan ke status Diterapkan.`,
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Menerapkan Kebijakan',
        message: 'Terjadi kesalahan sistem saat memproses penetapan kebijakan.',
      })
    }
  }

  // Handle toggle save / bookmark
  const handleToggleSave = async (item) => {
    const nextStatus = item.status === 'tersimpan' ? 'baru' : 'tersimpan'
    try {
      await statusMutation.mutateAsync({
        id: item.id,
        status: nextStatus,
      })

      addToast({
        type: 'success',
        title: nextStatus === 'tersimpan' ? 'Rekomendasi Disimpan' : 'Dihapus dari Tersimpan',
        message:
          nextStatus === 'tersimpan'
            ? 'Rekomendasi dimasukkan ke dalam daftar pantau pimpinan.'
            : 'Rekomendasi dikembalikan ke status awal.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Memperbarui Status',
        message: 'Terjadi kendala saat memperbarui status rekomendasi.',
      })
    }
  }

  // Handle ignore policy
  const handleIgnore = async (item) => {
    try {
      await statusMutation.mutateAsync({
        id: item.id,
        status: 'diabaikan',
      })

      addToast({
        type: 'info',
        title: 'Rekomendasi Diabaikan',
        message: 'Rekomendasi telah diarsipkan dan disembunyikan dari daftar aktif.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Mengabaikan',
        message: 'Terjadi kendala saat mengubah status rekomendasi.',
      })
    }
  }

  // Handle restore ignored policy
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
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Memulihkan',
        message: 'Terjadi kendala saat memulihkan rekomendasi.',
      })
    }
  }

  // Reset all filters
  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedPriority('Semua')
    setSelectedCategory('Semua Kategori')
    setSelectedStatus('Semua Status')
  }

  const results = data?.results || []
  const summary = data?.summary || { total: 6, tinggi: 3, sedang: 2, rendah: 1, diterapkan: 1 }

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Rekomendasi Kebijakan AI"
        subtitle="Formulasi kebijakan strategis berbasis sintesis analitik sektoral Kota Dumai."
        badgeText="Semua Role"
        badgeVariant="neutral"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            loading={isRefreshing}
            leftIcon={RefreshCw}
          >
            {isRefreshing ? 'Menyegarkan...' : 'Segarkan'}
          </Button>
        }
      />

      {/* 2. Priority Summary KPI Cards */}
      <RecommendationKPIs summary={summary} />

      {/* 3. Search and Multi-Criteria Filter Bar */}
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

      {/* 4. Recommendations Card Grid */}
      {results.length === 0 ? (
        <div className="bg-white border border-gray-200/90 rounded-xl p-12 text-center flex flex-col items-center">
          <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mb-3">
            <Inbox className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Tidak Ada Rekomendasi Ditemukan
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mb-4">
            Tidak ada rekomendasi kebijakan yang sesuai dengan kriteria filter atau pencarian Anda.
          </p>
          <Button variant="secondary" size="sm" onClick={handleResetFilters} className="text-xs">
            Reset Filter
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((rec) => (
            <RecommendationCard
              key={rec.id}
              item={rec}
              onApply={handleOpenApplyModal}
              onToggleSave={handleToggleSave}
              onIgnore={handleIgnore}
              onRestore={handleRestore}
              isUpdating={statusMutation.isPending}
            />
          ))}
        </div>
      )}

      {/* 5. Modal Confirm Apply Policy */}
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
