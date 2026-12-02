import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Clock,
  Search,
  RefreshCw,
  Download,
  ShieldCheck,
  User,
  Database,
  BarChart2,
  FileCheck2,
  FileText,
  FolderKanban,
  Calendar,
  Filter,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard, StatGrid } from '@/components/ui/StatCard'
import { useUIStore } from '@/store/useUIStore'
import { activityApi } from '@/api/activity'
import { INSTITUTION, APP } from '@/config/institution'
import { cn } from '@/utils/cn'

export function ActivityPage() {
  const { addToast } = useUIStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [moduleFilter, setModuleFilter] = useState('Semua Modul')
  const [dateFilter, setDateFilter] = useState('Semua Waktu')
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Fetch activity logs
  const { data: logsData, refetch, isLoading } = useQuery({
    queryKey: ['activity-logs'],
    queryFn: () => activityApi.getLogs(),
    staleTime: 0,
  })

  const logsList =
    (Array.isArray(logsData) ? logsData : logsData?.results) || []
  const auditSummary = logsData?.summary || {}

  // Refresh handler
  const handleRefresh = async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    const start = Date.now()
    try {
      await refetch()
      const elapsed = Date.now() - start
      if (elapsed < 600) {
        await new Promise((r) => setTimeout(r, 600 - elapsed))
      }
      addToast({
        type: 'success',
        title: 'Riwayat Disegarkan',
        message: 'Log aktivitas audit sistem telah diperbarui ke status terkini.',
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Export audit logs
  const handleExportLogs = () => {
    const textHeader = `
LOG AUDIT SISTEM INFORMASI TERPADU ANALISIS SEKTORAL (${APP.name})
${INSTITUTION.government.toUpperCase()} - ${INSTITUTION.agency.toUpperCase()}
Tanggal Ekspor: ${new Date().toLocaleString('id-ID')}
======================================================================
WAKTU     | PENGGUNA         | MODUL           | AKSI & TARGET
----------------------------------------------------------------------
`.trim()

    const rows = logsList.map(
      (log) =>
        `${log.dateGroup} ${log.time.padEnd(6)} | ${log.user.padEnd(16)} | ${(log.module || '-').padEnd(15)} | ${log.action}: ${log.target}`
    )

    const content = `${textHeader}\n${rows.join('\n')}\n======================================================================\nDokumen resmi log audit SPBE ${INSTITUTION.agencyShort}.`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Log_Audit_SITUAH_Dumai_${new Date().toISOString().slice(0, 10)}.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.URL.revokeObjectURL(url)

    addToast({
      type: 'success',
      title: 'Ekspor Log Audit Berhasil',
      message: 'Berkas log aktivitas telah tersimpan di komputer Anda.',
    })
  }

  // Filter logs
  const filteredLogs = logsList.filter((log) => {
    const query = searchQuery.toLowerCase()
    const matchSearch =
      log.user.toLowerCase().includes(query) ||
      log.action.toLowerCase().includes(query) ||
      log.target.toLowerCase().includes(query)

    const matchModule = moduleFilter === 'Semua Modul' || log.module === moduleFilter
    const matchDate = dateFilter === 'Semua Waktu' || log.dateGroup === dateFilter

    return matchSearch && matchModule && matchDate
  })

  // Group logs by dateGroup
  const groupedLogs = filteredLogs.reduce((acc, log) => {
    const group = log.dateGroup || 'LAINNYA'
    if (!acc[group]) acc[group] = []
    acc[group].push(log)
    return acc
  }, {})

  // Module Icon mapper & theme
  const getModuleMeta = (mod) => {
    switch (mod) {
      case 'Pengolahan Data':
        return { icon: Database, color: 'text-blue-600 bg-blue-50 border-blue-100' }
      case 'Analisis Data':
        return { icon: BarChart2, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' }
      case 'Rekomendasi':
        return { icon: FileCheck2, color: 'text-amber-600 bg-amber-50 border-amber-100' }
      case 'Laporan':
        return { icon: FileText, color: 'text-rose-600 bg-rose-50 border-rose-100' }
      case 'Kategori':
        return { icon: FolderKanban, color: 'text-teal-600 bg-teal-50 border-teal-100' }
      default:
        return { icon: Clock, color: 'text-gray-600 bg-gray-50 border-gray-100' }
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Riwayat Aktivitas & Log Audit Sistem"
        subtitle="Log audit riwayat aktivitas pengguna dan eksekusi analisis kebijakan Kota Dumai."
        badgeText="Semua Role"
        badgeVariant="neutral"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              loading={isRefreshing}
              leftIcon={RefreshCw}
              title="Segarkan Riwayat"
            >
              {isRefreshing ? 'Menyegarkan...' : 'Segarkan'}
            </Button>

            <Button
              variant="primary"
              size="sm"
              leftIcon={Download}
              onClick={handleExportLogs}
            >
              Ekspor Log Audit
            </Button>
          </div>
        }
      />

      {/* 2. 4 Audit KPI Cards */}
      <StatGrid cols={4}>
        <StatCard
          title="Total Aktivitas"
          value={auditSummary.total ?? logsList.length}
          hint="Audit Trail SPBE"
          badgeText="Terekam"
          badgeVariant="success"
          icon={Clock}
          tone="primary"
        />
        <StatCard
          title="Modifikasi Data"
          value={
            auditSummary.data_modifications ??
            logsList.filter((l) => l.module === 'Pengolahan Data').length
          }
          hint="Berkas Sektoral & SIDATIN"
          badgeText="Sinkron"
          badgeVariant="info"
          icon={Database}
          tone="success"
        />
        <StatCard
          title="Kebijakan Diterapkan"
          value={
            auditSummary.policies_applied ??
            logsList.filter((l) => l.module === 'Rekomendasi').length
          }
          hint="Instruksi Tindak Lanjut"
          badgeText="Eksekutif"
          badgeVariant="warning"
          icon={FileCheck2}
          tone="warning"
        />
        <StatCard
          title="Pengguna Aktif"
          value={`${auditSummary.active_users ?? new Set(logsList.map((l) => l.user)).size} Akun`}
          hint="Admin, Operator & OPD"
          badgeText="Terdaftar"
          badgeVariant="neutral"
          icon={User}
          tone="neutral"
        />
      </StatGrid>

      {/* 3. Filter Toolbar & Search */}
      <div className="bg-white border border-gray-200/80 rounded-xl p-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama pengguna, aksi, atau target berkas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-xs border border-gray-300 rounded-lg bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                aria-label="Filter Berdasarkan Modul"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="h-9 text-xs font-medium border border-gray-300 rounded-lg px-3 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
              >
                <option value="Semua Modul">Semua Modul</option>
                <option value="Pengolahan Data">Pengolahan Data</option>
                <option value="Analisis Data">Analisis Data</option>
                <option value="Rekomendasi">Rekomendasi</option>
                <option value="Laporan">Laporan</option>
                <option value="Kategori">Kategori</option>
              </select>
            </div>

            <div className="relative">
              <select
                aria-label="Filter Berdasarkan Waktu"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="h-9 text-xs font-medium border border-gray-300 rounded-lg px-3 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
              >
                <option value="Semua Waktu">Semua Waktu</option>
                <option value="HARI INI">Hari Ini</option>
                <option value="KEMARIN">Kemarin</option>
                <option value="MINGGU LALU">Minggu Lalu</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Cohesive Fluid Timeline Audit Feed */}
      <div className="space-y-6">
        {isLoading && logsList.length === 0 ? (
          <Card className="border border-gray-200/80 rounded-xl bg-white p-12 text-center text-gray-400 text-xs">
            Memuat riwayat aktivitas sistem...
          </Card>
        ) : Object.keys(groupedLogs).length === 0 ? (
          <Card className="border border-gray-200/80 rounded-xl bg-white p-12 text-center text-gray-400 text-xs">
            Tidak ada riwayat aktivitas yang sesuai dengan kriteria filter.
          </Card>
        ) : (
          Object.entries(groupedLogs).map(([groupTitle, logs]) => (
            <div key={groupTitle} className="space-y-3">
              {/* Date Group Marker Pill */}
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-2xs font-bold tracking-wider uppercase bg-slate-100 text-slate-700 border border-slate-200/80 shadow-2xs">
                  <Calendar className="w-3 h-3 text-primary" />
                  <span>{groupTitle}</span>
                </span>
                <span className="text-2xs text-gray-400 font-mono">
                  ({logs.length} catatan aktivitas)
                </span>
                <div className="flex-1 border-b border-gray-200/80 ml-2"></div>
              </div>

              {/* Group Timeline Card */}
              <Card className="border border-gray-200/90 rounded-xl bg-white shadow-2xs overflow-hidden">
                <div className="divide-y divide-gray-100">
                  {logs.map((log, idx) => {
                    const modMeta = getModuleMeta(log.module)
                    const ModIcon = modMeta.icon

                    return (
                      <div
                        key={log.id}
                        className="p-4 sm:p-4.5 hover:bg-slate-50/70 transition-colors duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                      >
                        {/* Left Side: Avatar + Verb + Target + Badges */}
                        <div className="flex items-start gap-3.5 min-w-0">
                          {/* User Avatar with subtle ring */}
                          <div className="relative shrink-0">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden ring-2 ring-blue-100">
                              {log.avatar ? (
                                <img
                                  src={log.avatar}
                                  alt={log.user}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                log.user.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            {/* Tiny status indicator */}
                            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow-2xs">
                              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            </div>
                          </div>

                          {/* Text & Meta details */}
                          <div className="space-y-1.5 min-w-0">
                            {/* Main action phrase */}
                            <div className="text-xs text-gray-700 leading-snug">
                              <span className="font-semibold text-gray-900 mr-1.5">
                                {log.user}
                              </span>
                              <span className="text-gray-600 mr-1.5">
                                {log.action}
                              </span>
                              <span className="font-semibold text-primary inline-block">
                                &ldquo;{log.target}&rdquo;
                              </span>
                            </div>

                            {/* Tags row */}
                            <div className="flex flex-wrap items-center gap-2 text-2xs">
                              {/* Module Tag */}
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 font-medium px-2 py-0.5 rounded-md border',
                                  modMeta.color
                                )}
                              >
                                <ModIcon className="w-3 h-3" />
                                Modul {log.module}
                              </span>

                              {/* SPBE Audit Verified Tag */}
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium bg-emerald-50/80 border border-emerald-200/60 px-2 py-0.5 rounded-md">
                                <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                                Audit Log Terverifikasi SPBE
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right Side: Timestamp Badge */}
                        <div className="shrink-0 flex items-center sm:justify-end">
                          <span className="font-mono text-2xs font-medium text-gray-500 bg-slate-50 border border-slate-200/70 px-2.5 py-1 rounded-md group-hover:border-slate-300 transition-colors">
                            {log.time} WIB
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
