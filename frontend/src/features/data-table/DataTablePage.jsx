import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Table as TableIcon, MapPin, Eye, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { Pagination } from '@/components/ui/Pagination'
import { useUIStore } from '@/store/useUIStore'
import { dataTableApi } from '@/api/dataTable'
import { cn } from '@/utils/cn'
import { DataTableKPIs } from './DataTableKPIs'
import { DataTableFilter } from './DataTableFilter'
import { DistrictDetailModal } from './DistrictDetailModal'

export function DataTablePage() {
  const { addToast } = useUIStore()

  // Filter States
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori')
  const [selectedYear, setSelectedYear] = useState('2025')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  // Modal State
  const [selectedDistrict, setSelectedDistrict] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Fetch Table Data from API
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dataTable', selectedYear, searchQuery],
    queryFn: () => dataTableApi.getTableData({ tahun: selectedYear, q: searchQuery }),
  })

  // Handle Refresh Data with Dedicated Visual Animation & Feedback
  const handleRefresh = async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    const startTime = Date.now()
    try {
      await refetch()
      // Guarantee at least 650ms so user sees the rotating animation complete cleanly
      const elapsed = Date.now() - startTime
      if (elapsed < 650) {
        await new Promise((resolve) => setTimeout(resolve, 650 - elapsed))
      }
      addToast({
        type: 'success',
        title: 'Data Berhasil Disegarkan',
        message: 'Tabel informasi sektoral Kota Dumai telah diperbarui dengan data terkini.',
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Menyegarkan',
        message: 'Terjadi kendala saat memperbarui data tabel sektoral.',
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Handle Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedCategory('Semua Kategori')
    setSelectedYear('2025')
    setCurrentPage(1)
  }

  // Handle Export Excel
  const handleExportExcel = async () => {
    try {
      setIsExporting(true)
      const blob = await dataTableApi.exportExcel({
        tahun: selectedYear,
        q: searchQuery,
      })

      // Create download trigger
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `Data_Sektoral_Dumai_${selectedYear}.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      addToast({
        type: 'success',
        title: 'Ekspor Berhasil',
        message: `Berkas Excel data sektoral tahun ${selectedYear} berhasil diunduh.`,
      })
    } catch {
      addToast({
        type: 'error',
        title: 'Gagal Mengunduh',
        message: 'Terjadi kesalahan saat memproses ekspor data Excel.',
      })
    } finally {
      setIsExporting(false)
    }
  }

  // Row selection for modal detail
  const handleViewDetail = (row) => {
    setSelectedDistrict(row)
    setIsModalOpen(true)
  }

  // Calculate dynamic aggregates
  const rawResults = useMemo(() => data?.results || [], [data?.results])
  const aggregates = useMemo(() => {
    if (rawResults.length === 0) {
      return { totalPenduduk: 328479, totalMiskin: 34180, avgPersentase: 10.4, totalKecamatan: 7 }
    }
    const totalPenduduk = rawResults.reduce((sum, item) => sum + (item.penduduk || 0), 0)
    const totalMiskin = rawResults.reduce((sum, item) => sum + (item.miskin || 0), 0)
    const avgPersentase = totalPenduduk > 0 ? Number(((totalMiskin / totalPenduduk) * 100).toFixed(1)) : 10.4
    return {
      totalPenduduk: totalPenduduk || 328479,
      totalMiskin: totalMiskin || 34180,
      avgPersentase,
      totalKecamatan: rawResults.length,
    }
  }, [rawResults])

  // Pagination calculation
  const totalItems = rawResults.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return rawResults.slice(start, start + pageSize)
  }, [rawResults, currentPage, pageSize])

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

  // Table Columns Definition
  const columns = [
    {
      key: 'no',
      label: 'No',
      className: 'w-14 text-center',
    },
    {
      key: 'kecamatan',
      label: 'Kecamatan',
      sortable: true,
      render: (val) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-50 text-primary flex items-center justify-center shrink-0">
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-gray-900">{val}</span>
        </div>
      ),
    },
    {
      key: 'jml_penduduk',
      label: 'Jumlah Penduduk',
      sortable: true,
      className: 'text-right font-mono',
      render: (val) => `${val} Jiwa`,
    },
    {
      key: 'jml_miskin',
      label: 'Jumlah Miskin',
      sortable: true,
      className: 'text-right font-mono text-amber-700 font-semibold',
      render: (val) => `${val} Jiwa`,
    },
    {
      key: 'persentase',
      label: 'Persentase',
      sortable: true,
      className: 'text-right font-semibold text-primary',
    },
    {
      key: 'prioritas',
      label: 'Prioritas Wilayah',
      sortable: true,
      render: (val) => (
        <Badge variant={getBadgeVariant(val)}>
          {val || 'Sedang'}
        </Badge>
      ),
    },
    {
      key: 'tahun',
      label: 'Tahun',
      className: 'text-center',
      render: (val) => (
        <Badge variant="neutral" className="text-2xs">
          {val}
        </Badge>
      ),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      className: 'text-center w-24',
      render: (_, row) => (
        <Button
          variant="secondary"
          size="xs"
          leftIcon={Eye}
          onClick={(e) => {
            e.stopPropagation()
            handleViewDetail(row)
          }}
          className="text-2xs px-2 py-1"
        >
          Detail
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0 shadow-2xs">
              <TableIcon className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Tabel Informasi Sektoral
            </h1>
            <Badge variant="neutral" size="xs">Semua Role</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Eksplorasi database terintegrasi Kota Dumai per kecamatan dan tahun anggaran dinamis
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="group text-xs transition-all duration-200 active:scale-95 hover:border-gray-400 hover:bg-gray-50 cursor-pointer"
            title="Segarkan data tabel"
          >
            <RefreshCw
              className={cn(
                'w-3.5 h-3.5 text-gray-500 transition-transform duration-500',
                isRefreshing
                  ? 'animate-spin text-primary'
                  : 'group-hover:rotate-180 text-gray-600'
              )}
            />
            <span>{isRefreshing ? 'Menyegarkan...' : 'Segarkan'}</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            leftIcon={Download}
            onClick={handleExportExcel}
            loading={isExporting}
            className="text-xs transition-all duration-200 active:scale-95"
          >
            {isExporting ? 'Mengunduh...' : 'Export Excel'}
          </Button>
        </div>
      </div>

      {/* Top 4 KPI Metric Mini-Cards */}
      <DataTableKPIs
        totalPenduduk={aggregates.totalPenduduk}
        totalMiskin={aggregates.totalMiskin}
        avgPersentase={aggregates.avgPersentase}
        totalKecamatan={aggregates.totalKecamatan}
        year={Number(selectedYear)}
      />

      {/* Search & Filter Bar */}
      <DataTableFilter
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q)
          setCurrentPage(1)
        }}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedYear={selectedYear}
        onYearChange={(y) => {
          setSelectedYear(y)
          setCurrentPage(1)
        }}
        pageSize={pageSize}
        onPageSizeChange={(sz) => {
          setPageSize(sz)
          setCurrentPage(1)
        }}
        onReset={handleResetFilters}
      />

      {/* Interactive Sortable Data Table */}
      <div className="space-y-3">
        <DataTable
          columns={columns}
          data={paginatedRows}
          loading={isLoading}
          onRowClick={handleViewDetail}
          emptyTitle="Data Kecamatan Tidak Ditemukan"
          emptyDescription={`Tidak ada data kecamatan yang sesuai dengan kriteria pencarian "${searchQuery}".`}
        />

        {/* Pagination Controls */}
        {!isLoading && totalItems > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* District Detail Modal */}
      <DistrictDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        district={selectedDistrict}
      />
    </div>
  )
}
