import React from 'react'
import { Search, X, RotateCcw, Filter } from 'lucide-react'

export function DataTableFilter({
  searchQuery = '',
  onSearchChange,
  selectedCategory = 'Semua Kategori',
  onCategoryChange,
  selectedYear = '2025',
  onYearChange,
  pageSize = 10,
  onPageSizeChange,
  onReset,
  yearOptions = ['2025', '2024', '2023', '2022', '2021'],
  categoryOptions = [
    'Semua Kategori',
    'Kependudukan & Sosial',
    'Pendidikan',
    'Kesehatan',
    'Ketenagakerjaan',
    'Infrastruktur',
  ],
}) {
  return (
    <div className="bg-white p-4 rounded-card border border-gray-200 shadow-soft space-y-3">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-700">
          <Filter className="w-3.5 h-3.5 text-primary" />
          <span>Filter & Parameter Data</span>
        </div>
        {(searchQuery || selectedCategory !== 'Semua Kategori' || selectedYear !== '2025') && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-2xs text-gray-500 hover:text-primary transition-colors font-medium cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Filter</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        {/* Search Input */}
        <div className="lg:col-span-5 relative">
          <label htmlFor="table-search" className="block text-2xs font-semibold text-gray-600 mb-1">
            Pencarian Kecamatan / Kata Kunci
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="table-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari kecamatan (mis. Dumai Barat, Medang Kampai)..."
              className="w-full pl-9 pr-8 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-gray-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Kategori Sektor Selector */}
        <div className="lg:col-span-3">
          <label htmlFor="table-category" className="block text-2xs font-semibold text-gray-600 mb-1">
            Kategori Sektor
          </label>
          <select
            id="table-category"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          >
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Tahun Anggaran Selector */}
        <div className="lg:col-span-2">
          <label htmlFor="table-year" className="block text-2xs font-semibold text-gray-600 mb-1">
            Tahun Data
          </label>
          <select
            id="table-year"
            value={selectedYear}
            onChange={(e) => onYearChange(e.target.value)}
            className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          >
            {yearOptions.map((yr) => (
              <option key={yr} value={yr}>
                Tahun {yr}
              </option>
            ))}
          </select>
        </div>

        {/* Baris per Halaman Selector */}
        <div className="lg:col-span-2">
          <label htmlFor="table-page-size" className="block text-2xs font-semibold text-gray-600 mb-1">
            Baris per Halaman
          </label>
          <select
            id="table-page-size"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="w-full px-3 py-2 text-xs text-gray-800 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          >
            <option value={5}>5 baris</option>
            <option value={10}>10 baris</option>
            <option value={20}>20 baris</option>
          </select>
        </div>
      </div>
    </div>
  )
}
