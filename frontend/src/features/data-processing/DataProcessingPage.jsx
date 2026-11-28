import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Database, RefreshCw } from 'lucide-react'
import { datasetsApi, categoriesApi } from '@/api'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FileDropzone } from './FileDropzone'
import { ProcessingQueue } from './ProcessingQueue'
import { DatasetPreview } from './DatasetPreview'
import { MatchReport } from './MatchReport'

export function DataProcessingPage() {
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const { addToast } = useUIStore()

  const [selectedDataset, setSelectedDataset] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)

  // 1. Fetch Categories for Dropzone selector
  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  })

  // 2. Fetch Datasets with polling if any dataset is processing
  const datasetsQuery = useQuery({
    queryKey: ['datasets'],
    queryFn: datasetsApi.getAll,
    refetchInterval: (query) => {
      const data = query.state.data
      const hasProcessing = data?.results?.some((item) => item.status === 'processing')
      return hasProcessing ? 2500 : false
    },
  })

  const datasets = datasetsQuery.data?.results || []

  // Default active dataset to the first one if not set
  const activeDataset = selectedDataset || datasets[0] || null

  // 3. Fetch Preview for Active Dataset
  const previewQuery = useQuery({
    queryKey: ['dataset-preview', activeDataset?.id],
    queryFn: () => datasetsApi.getPreview(activeDataset?.id),
    enabled: Boolean(activeDataset?.id),
  })

  // 4. Fetch Match Report for Active Dataset
  const matchReportQuery = useQuery({
    queryKey: ['dataset-match-report', activeDataset?.id],
    queryFn: () => datasetsApi.getMatchReport(activeDataset?.id),
    enabled: Boolean(activeDataset?.id),
  })

  // Mutations
  const uploadMutation = useMutation({
    mutationFn: ({ formData, onProgress }) => datasetsApi.upload(formData, onProgress),
    onSuccess: (newDataset) => {
      queryClient.invalidateQueries({ queryKey: ['datasets'] })
      setSelectedDataset(newDataset)
      addToast({
        type: 'success',
        title: 'Berkas Berhasil Diunggah',
        message: 'Berkas telah dimasukkan ke dalam antrean validasi data sektoral.',
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Mengunggah',
        message: 'Terjadi kesalahan saat mengunggah berkas. Periksa koneksi Anda.',
      })
    },
  })

  const processMutation = useMutation({
    mutationFn: (id) => datasetsApi.processDataset(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['datasets'] })
      queryClient.invalidateQueries({ queryKey: ['dataset-preview', activeDataset?.id] })
      addToast({
        type: 'success',
        title: 'Data Berhasil Diproses',
        message: 'Data sektoral telah diverifikasi dan disimpan ke repositori analitik.',
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Memproses Data',
        message: 'Terjadi kesalahan sistem saat memproses data.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => datasetsApi.deleteDataset(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['datasets'] })
      if (selectedDataset?.id === itemToDelete?.id) {
        setSelectedDataset(null)
      }
      setDeleteDialogOpen(false)
      setItemToDelete(null)
      addToast({
        type: 'info',
        title: 'Berkas Dihapus',
        message: 'Berkas telah dihapus dari repositori pengolahan data.',
      })
    },
  })

  const syncSidatinMutation = useMutation({
    mutationFn: datasetsApi.syncSidatin,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['datasets'] })
      addToast({
        type: 'success',
        title: 'Sinkronisasi SIDATIN Berhasil',
        message: `${res.syncedRecords || 142} rekaman berhasil disinkronkan dari sidatin.dumaikota.go.id.`,
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Sinkronisasi Gagal',
        message: 'Tidak dapat terhubung ke server SIDATIN Kota Dumai.',
      })
    },
  })

  const handleUpload = (formData, onProgress) => {
    return uploadMutation.mutateAsync({ formData, onProgress })
  }

  const handlePromptDelete = (dataset) => {
    setItemToDelete(dataset)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      deleteMutation.mutate(itemToDelete.id)
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0 shadow-2xs">
              <Database className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Pengolahan Data Sektoral
            </h1>
            <Badge variant="info" size="xs">Admin & Operator</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Import, validasi skema, dan kelola alur data statistik sektoral Kota Dumai
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          {/* Sinkronisasi SIDATIN Button (Khusus Admin) */}
          {user?.role === 'admin' && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={RefreshCw}
              onClick={() => syncSidatinMutation.mutate()}
              loading={syncSidatinMutation.isPending}
              className="border-primary/20 text-primary hover:bg-blue-50"
            >
              Sinkronisasi SIDATIN
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            leftIcon={Database}
            onClick={() => datasetsQuery.refetch()}
            loading={datasetsQuery.isFetching}
          >
            Segarkan Antrean
          </Button>
        </div>
      </div>

      {/* 2. File Upload Dropzone */}
      <FileDropzone
        categories={categoriesQuery.data?.results || []}
        onUpload={handleUpload}
        isUploading={uploadMutation.isPending}
      />

      {/* 3. Main Workspace: Queue & Inspection Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Processing Queue (5 Cols) */}
        <div className="lg:col-span-5">
          <ProcessingQueue
            datasets={datasets}
            selectedDatasetId={activeDataset?.id}
            onSelectDataset={(d) => setSelectedDataset(d)}
            onDeleteDataset={handlePromptDelete}
            isLoading={datasetsQuery.isLoading}
            isError={datasetsQuery.isError}
            onRetry={() => datasetsQuery.refetch()}
          />
        </div>

        {/* Right Column: Preview & Match Report (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Preview Component */}
          <DatasetPreview
            previewData={previewQuery.data}
            isLoading={previewQuery.isLoading}
            isError={previewQuery.isError}
            onRetry={() => previewQuery.refetch()}
            datasetName={activeDataset?.name}
            datasetStatus={activeDataset?.status}
            isProcessing={processMutation.isPending}
            onProcess={() => processMutation.mutate(activeDataset?.id)}
            onDelete={() => handlePromptDelete(activeDataset)}
          />

          {/* Schema Match Report */}
          <MatchReport
            reportData={matchReportQuery.data}
            isLoading={matchReportQuery.isLoading}
            isError={matchReportQuery.isError}
            onRetry={() => matchReportQuery.refetch()}
          />
        </div>
      </div>

      {/* Confirmation Dialog for Deleting Dataset */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false)
          setItemToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Hapus Berkas Dataset"
        message={`Apakah Anda yakin ingin menghapus "${itemToDelete?.name}"? Berkas yang dihapus tidak dapat dipulihkan kembali.`}
        confirmLabel="Hapus Berkas"
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
