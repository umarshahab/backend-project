import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, RefreshCw, X, FolderKanban } from 'lucide-react'
import { categoriesApi } from '@/api'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { CategoryCard } from './CategoryCard'
import { CategoryModal } from './CategoryModal'

export function CategoriesPage() {
  const queryClient = useQueryClient()
  const { addToast } = useUIStore()

  // Filters & State
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('Semua')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)

  // Fetch Categories Query
  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  })

  const categories = useMemo(
    () => categoriesQuery.data?.results || [],
    [categoriesQuery.data?.results]
  )

  // Filter Logic
  const filteredCategories = useMemo(() => {
    return categories.filter((cat) => {
      const matchSearch =
        cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cat.description && cat.description.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchStatus =
        selectedStatus === 'Semua' || cat.status.toLowerCase() === selectedStatus.toLowerCase()

      return matchSearch && matchStatus
    })
  }, [categories, searchQuery, selectedStatus])

  // Status counts for tabs
  const statusCounts = useMemo(() => {
    const counts = { Semua: categories.length, Aktif: 0, Perbaikan: 0, Draft: 0 }
    categories.forEach((cat) => {
      if (counts[cat.status] !== undefined) {
        counts[cat.status]++
      }
    })
    return counts
  }, [categories])

  // Mutations
  const createMutation = useMutation({
    mutationFn: categoriesApi.create,
    onSuccess: (newCat) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setIsModalOpen(false)
      addToast({
        type: 'success',
        title: 'Kategori Ditambahkan',
        message: `Kategori "${newCat.name}" berhasil dibuat dan siap digunakan.`,
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Menambah Kategori',
        message: 'Terjadi kesalahan sistem saat menyimpan kategori.',
      })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => categoriesApi.update(id, data),
    onSuccess: (updatedCat) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setIsModalOpen(false)
      setEditingCategory(null)
      addToast({
        type: 'success',
        title: 'Kategori Diperbarui',
        message: `Perubahan pada kategori "${updatedCat.name}" berhasil disimpan.`,
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Memperbarui Kategori',
        message: 'Terjadi kesalahan saat memperbarui data kategori.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: categoriesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setDeleteDialogOpen(false)
      setItemToDelete(null)
      addToast({
        type: 'info',
        title: 'Kategori Dihapus',
        message: 'Kategori sektoral telah dihapus dari sistem.',
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Menghapus Kategori',
        message: 'Kategori tidak dapat dihapus jika masih terikat dengan dataset aktif.',
      })
    },
  })

  const handleOpenAddModal = () => {
    setEditingCategory(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (cat) => {
    setEditingCategory(cat)
    setIsModalOpen(true)
  }

  const handlePromptDelete = (cat) => {
    setItemToDelete(cat)
    setDeleteDialogOpen(true)
  }

  const handleModalSubmit = (formData) => {
    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      deleteMutation.mutate(itemToDelete.id)
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0 shadow-2xs">
              <FolderKanban className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Manajemen Kategori Data
            </h1>
            <Badge variant="info" size="xs">Admin & Operator</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Klasifikasikan pengolahan analitik berbasis rumpun data sektoral Dumai
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={RefreshCw}
            onClick={() => categoriesQuery.refetch()}
            loading={categoriesQuery.isFetching}
          >
            Segarkan
          </Button>

          <Button
            variant="primary"
            size="sm"
            leftIcon={Plus}
            onClick={handleOpenAddModal}
          >
            Tambah Kategori
          </Button>
        </div>
      </div>

      {/* 2. Filter & Search Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-card border border-surface-border shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kategori atau deskripsi sektor..."
            className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-gray-200 rounded-lg text-body-dark placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto overflow-x-auto">
          {['Semua', 'Aktif', 'Perbaikan', 'Draft'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setSelectedStatus(status)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                selectedStatus === status
                  ? 'bg-white text-primary shadow-xs font-semibold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <span>{status}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  selectedStatus === status
                    ? 'bg-primary/10 text-primary font-bold'
                    : 'bg-gray-200/80 text-gray-500'
                }`}
              >
                {statusCounts[status] || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Category Cards Grid */}
      {categoriesQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-5 rounded-card border border-gray-200 bg-white space-y-3">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-12 w-full" />
              <div className="pt-3 border-t border-gray-100 flex justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : categoriesQuery.isError ? (
        <ErrorState
          message="Gagal memuat daftar kategori sektoral."
          onRetry={() => categoriesQuery.refetch()}
        />
      ) : filteredCategories.length === 0 ? (
        <EmptyState
          title="Tidak Ada Kategori Sektoral"
          description={
            searchQuery
              ? `Tidak ditemukan kategori yang cocok dengan "${searchQuery}". Coba kata kunci lain.`
              : 'Belum ada kategori data yang didaftarkan pada filter ini.'
          }
          actionLabel="Tambah Kategori Pertama"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCategories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onEdit={handleOpenEditModal}
              onDelete={handlePromptDelete}
            />
          ))}
        </div>
      )}

      {/* 4. Add / Edit Category Modal */}
      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingCategory(null)
        }}
        onSubmit={handleModalSubmit}
        initialData={editingCategory}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* 5. Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false)
          setItemToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Hapus Kategori Sektoral"
        message={`Apakah Anda yakin ingin menghapus kategori "${itemToDelete?.name}"? Dataset yang terhubung dengan kategori ini mungkin akan terpengaruh.`}
        confirmLabel="Hapus Kategori"
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
