import React, { useState } from 'react'
import {
  Server,
  Activity,
  Cpu,
  HardDrive,
  Search,
  Download,
  Pause,
  Play,
  Trash2,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard, StatGrid } from '@/components/ui/StatCard'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'

export function SystemLogsPage() {
  const { addToast } = useUIStore()
  const [logFilter, setLogFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [isStreaming, setIsStreaming] = useState(true)

  const initialLogs = [
    {
      id: 1,
      time: '13:05:42',
      level: 'INFO',
      source: 'Django-Core',
      msg: 'HTTP GET /api/insights/?kategori=Kemiskinan&tahun=2025 200 OK (36ms)',
    },
    {
      id: 2,
      time: '13:05:18',
      level: 'SUCCESS',
      source: 'SIDATIN-Sync',
      msg: 'Koneksi gateway sidatin.dumaikota.go.id tervalidasi. 48 record spasial disinkronkan.',
    },
    {
      id: 3,
      time: '13:04:55',
      level: 'INFO',
      source: 'Auth-Service',
      msg: 'Autentikasi sesi berhasil untuk pengguna "admin" (Dinas Komunikasi dan Informatika).',
    },
    {
      id: 4,
      time: '13:03:12',
      level: 'WARN',
      source: 'Analysis-Worker',
      msg: 'Cache multivariat kadaluarsa untuk Dumai Barat. Mengomputasi ulang matriks korelasi Pearson.',
    },
    {
      id: 5,
      time: '13:02:40',
      level: 'INFO',
      source: 'Policy-Engine',
      msg: 'Penyusunan sintesis AI selesai: Akurasi model OLS terhitung 95,4% dengan confidence interval 99%.',
    },
    {
      id: 6,
      time: '13:00:02',
      level: 'INFO',
      source: 'Scheduler-Cron',
      msg: 'Jadwal pembersihan berkas temporary dan audit session pool berjalan normal (0 stale entries).',
    },
    {
      id: 7,
      time: '12:58:19',
      level: 'SUCCESS',
      source: 'Database-PG',
      msg: 'Database connection pool PostgreSQL si_tuah_db operational: 12/50 active connections.',
    },
  ]

  const [logs, setLogs] = useState(initialLogs)

  // Clear logs handler
  const handleClear = () => {
    setLogs([])
    addToast({
      type: 'info',
      title: 'Konsol Dibersihkan',
      message: 'Log tampilan telah dikosongkan.',
    })
  }

  // Export logs handler
  const handleExport = () => {
    const textContent = logs
      .map((l) => `[${l.time}] [${l.level.padEnd(7)}] [${l.source.padEnd(15)}] ${l.msg}`)
      .join('\n')

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Server_Logs_Dumai_${new Date().toISOString().slice(0, 10)}.log`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.URL.revokeObjectURL(url)

    addToast({
      type: 'success',
      title: 'Ekspor Log Berhasil',
      message: 'Berkas log server (.log) berhasil diunduh.',
    })
  }

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    const matchFilter = logFilter === 'ALL' || log.level.toUpperCase() === logFilter.toUpperCase()
    const query = searchQuery.toLowerCase()
    const matchSearch =
      log.msg.toLowerCase().includes(query) ||
      log.source.toLowerCase().includes(query) ||
      log.level.toLowerCase().includes(query)

    return matchFilter && matchSearch
  })

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Log Sistem & Telemetri Server"
        subtitle="Monitoring performa server backend, latensi gateway, dan trace aktivitas kernel sistem."
        badgeText="Khusus Admin"
        badgeVariant="danger"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsStreaming(!isStreaming)}
              leftIcon={isStreaming ? Pause : Play}
            >
              {isStreaming ? 'Jeda Stream' : 'Lanjutkan Stream'}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleClear}
              leftIcon={Trash2}
            >
              Bersihkan
            </Button>

            <Button
              variant="primary"
              size="sm"
              leftIcon={Download}
              onClick={handleExport}
            >
              Ekspor Log (.log)
            </Button>
          </div>
        }
      />

      {/* 2. 4 Telemetry Health KPI Cards */}
      <StatGrid cols={4}>
        <StatCard
          title="API Backend Gateway"
          value="200 OK"
          hint="Rata-rata Latensi 38ms"
          badgeText="Online"
          badgeVariant="success"
          icon={Server}
          tone="success"
        />
        <StatCard
          title="Basis Data PostgreSQL"
          value="12 / 50"
          hint="Pool Koneksi Aktif"
          badgeText="Normal"
          badgeVariant="info"
          icon={HardDrive}
          tone="primary"
        />
        <StatCard
          title="Beban CPU Server"
          value="14%"
          hint="4 vCPU Diskominfo Cloud"
          badgeText="Rendah"
          badgeVariant="success"
          icon={Cpu}
          tone="success"
        />
        <StatCard
          title="Penggunaan Memori (RAM)"
          value="2,8 / 8 GB"
          hint="Cache Redis & Gunicorn"
          badgeText="35%"
          badgeVariant="neutral"
          icon={Activity}
          tone="warning"
        />
      </StatGrid>

      {/* 3. Filter & Search Toolbar */}
      <Card className="border border-gray-200/80 rounded-xl shadow-soft bg-white">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari pesan log, source, atau status HTTP..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 pl-9 pr-3 text-xs border border-gray-300 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-lg border border-gray-200/80 text-xs">
              {['ALL', 'INFO', 'SUCCESS', 'WARN', 'ERROR'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLogFilter(lvl)}
                  className={cn(
                    'px-2.5 py-1 text-2xs font-bold font-mono rounded-md transition-all cursor-pointer select-none',
                    logFilter === lvl
                      ? 'bg-white text-gray-900 shadow-2xs font-semibold'
                      : 'text-gray-500 hover:text-gray-900'
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4. Dark Terminal Console Viewer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 sm:p-5 shadow-xl font-mono text-xs text-slate-200 space-y-3">
        {/* Terminal Title Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-slate-400 text-2xs">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
            </div>
            <span className="ml-2 font-bold text-slate-300">
              si-tuah-backend-worker@dumai-cloud-01:~$ tail -f /var/log/si_tuah/server.log
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-emerald-400 font-semibold">STREAM LIVE</span>
          </div>
        </div>

        {/* Log Entries */}
        <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-2 select-text font-mono">
          {filteredLogs.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs">
              Tidak ada baris log yang cocok dengan filter.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isInfo = log.level === 'INFO'
              const isSuccess = log.level === 'SUCCESS'
              const isWarn = log.level === 'WARN'
              const isError = log.level === 'ERROR'

              return (
                <div
                  key={log.id}
                  className="flex items-start gap-2.5 hover:bg-slate-900/80 p-1.5 rounded transition-colors"
                >
                  <span className="text-slate-500 shrink-0 font-medium select-none">
                    [{log.time}]
                  </span>

                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded text-3xs font-bold shrink-0',
                      isInfo && 'bg-blue-950 text-blue-300 border border-blue-800',
                      isSuccess && 'bg-emerald-950 text-emerald-300 border border-emerald-800',
                      isWarn && 'bg-amber-950 text-amber-300 border border-amber-800',
                      isError && 'bg-rose-950 text-rose-300 border border-rose-800'
                    )}
                  >
                    {log.level}
                  </span>

                  <span className="text-indigo-400 font-medium shrink-0">
                    [{log.source}]
                  </span>

                  <span className="text-slate-200 break-all flex-1">
                    {log.msg}
                  </span>
                </div>
              )
            })
          )}
        </div>

        {/* Terminal Footer */}
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-2xs text-slate-500">
          <span>Menampilkan {filteredLogs.length} dari {logs.length} entri log</span>
          <span>Protokol Enkripsi: TLS 1.3 &bull; Standar Keamanan BSSN SPBE</span>
        </div>
      </div>
    </div>
  )
}
