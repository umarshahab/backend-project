import React, { useState } from 'react'
import {
  Database,
  Sliders,
  ShieldAlert,
  Save,
  RefreshCw,
  Key,
  HardDrive,
  Download,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { Switch } from '@/components/ui/Switch'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'

export function SettingsPage() {
  const { addToast } = useUIStore()
  const [activeTab, setActiveTab] = useState('sidatin')
  const [isSaving, setIsSaving] = useState(false)
  const [isTesting, setIsTesting] = useState(false)

  // SIDATIN Form State
  const [endpoint, setEndpoint] = useState('https://sidatin.dumaikota.go.id/api/v2')
  const [apiKey, setApiKey] = useState('dmi_sec_live_99a8b7c6d5e4f3a2b1c0d9e8')
  const [syncInterval, setSyncInterval] = useState('harian')
  const [autoSync, setAutoSync] = useState(true)

  // Thresholds State
  const [povertyThreshold, setPovertyThreshold] = useState('11.5')
  const [rpjmdTarget, setRpjmdTarget] = useState('10.2')
  const [disparityThreshold, setDisparityThreshold] = useState('0.40')

  // System & Security State
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [logRetentionDays, setLogRetentionDays] = useState('180')
  const [adminEmail, setAdminEmail] = useState('diskominfo@dumaikota.go.id')

  // Handle Save
  const handleSave = () => {
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      addToast({
        type: 'success',
        title: 'Pengaturan Berhasil Disimpan',
        message: 'Konfigurasi integrasi dan parameter sistem telah diperbarui.',
      })
    }, 600)
  }

  // Handle Test Connection
  const handleTestConnection = () => {
    setIsTesting(true)
    setTimeout(() => {
      setIsTesting(false)
      addToast({
        type: 'success',
        title: 'Koneksi SIDATIN Sukses',
        message: 'Respons HTTP 200 OK dari server Bappeda Kota Dumai (Latensi 42ms).',
      })
    }, 800)
  }

  const tabs = [
    { id: 'sidatin', label: 'Integrasi SIDATIN', icon: Database },
    { id: 'thresholds', label: 'Parameter Analitik & RPJMD', icon: Sliders },
    { id: 'security', label: 'Sistem & Keamanan SPBE', icon: ShieldAlert },
    { id: 'backup', label: 'Pencadangan Data', icon: HardDrive },
  ]

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Pengaturan Sistem & Integrasi SPBE"
        subtitle="Konfigurasi koneksi portal SIDATIN, parameter analitik spasial, dan keamanan SPBE."
        badgeText="Khusus Admin"
        badgeVariant="danger"
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={Save}
            loading={isSaving}
            onClick={handleSave}
            className="text-xs transition-all duration-200 active:scale-95 shadow-2xs"
          >
            Simpan Pengaturan
          </Button>
        }
      />

      {/* 2. Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none shadow-2xs',
                isActive
                  ? 'bg-primary text-white border border-primary'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* 3. Tab Contents */}
      {/* TAB 1: INTEGRASI SIDATIN */}
      {activeTab === 'sidatin' && (
        <Card className="border border-gray-200/80 rounded-xl shadow-soft bg-white">
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Integrasi Portal SIDATIN Bappeda Kota Dumai
                </h3>
                <p className="text-xs text-gray-500">
                  Sinkronisasi basis data sektoral otomatis melalui jalur API aman Pemkot Dumai
                </p>
              </div>
              <Button
                variant="secondary"
                size="xs"
                leftIcon={RefreshCw}
                loading={isTesting}
                onClick={handleTestConnection}
                className="text-xs shadow-2xs"
              >
                Uji Koneksi API
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Endpoint URL Gateway SIDATIN
                </label>
                <input
                  type="text"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  className="w-full h-8 text-xs font-mono border border-gray-300 rounded-lg px-3 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                />
                <span className="text-2xs text-gray-400 mt-1 block">
                  Protokol HTTPS terenkripsi TLS 1.3
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  API Key / Secret Token Dinas
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full h-8 text-xs font-mono border border-gray-300 rounded-lg px-3 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                  />
                  <Key className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
                <span className="text-2xs text-gray-400 mt-1 block">
                  Token otorisasi antar-OPD bersertifikat BSrE
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Frekuensi Sinkronisasi Data
                </label>
                <select
                  value={syncInterval}
                  onChange={(e) => setSyncInterval(e.target.value)}
                  className="w-full h-8 text-xs font-medium border border-gray-300 rounded-lg px-2.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
                >
                  <option value="per-jam">Setiap Jam (Real-time update)</option>
                  <option value="harian">Harian (Pukul 02:00 WIB)</option>
                  <option value="mingguan">Mingguan (Setiap Hari Senin)</option>
                  <option value="bulanan">Bulanan (Tanggal 1 Setiap Bulan)</option>
                </select>
              </div>

              <div className="flex flex-col justify-center">
                <Switch
                  checked={autoSync}
                  onChange={setAutoSync}
                  label="Aktifkan Sinkronisasi Cron Job"
                  description="Sistem akan menarik dataset terbaru secara berkala di latar belakang"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: THRESHOLDS */}
      {activeTab === 'thresholds' && (
        <Card className="border border-gray-200/80 rounded-xl shadow-soft bg-white">
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="pb-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">
                Ambang Batas Parameter Analitik Spasial
              </h3>
              <p className="text-xs text-gray-500">
                Kriteria batas persentase kemiskinan dan disparitas untuk klasifikasi prioritas kebijakan
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Batas Kemiskinan Kritis (Merah / %)
                </label>
                <div className="flex items-center">
                  <input
                    type="number"
                    step="0.1"
                    value={povertyThreshold}
                    onChange={(e) => setPovertyThreshold(e.target.value)}
                    className="w-full h-8 text-xs font-mono border border-gray-300 rounded-lg px-3 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                  />
                  <span className="ml-2 text-xs font-bold text-gray-500">%</span>
                </div>
                <span className="text-2xs text-gray-400 mt-1 block">
                  Kecamatan di atas angka ini berstatus Prioritas Tinggi
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Target RPJMD Kota Dumai (%)
                </label>
                <div className="flex items-center">
                  <input
                    type="number"
                    step="0.1"
                    value={rpjmdTarget}
                    onChange={(e) => setRpjmdTarget(e.target.value)}
                    className="w-full h-8 text-xs font-mono border border-gray-300 rounded-lg px-3 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                  />
                  <span className="ml-2 text-xs font-bold text-gray-500">%</span>
                </div>
                <span className="text-2xs text-gray-400 mt-1 block">
                  Target angka kemiskinan RPJMD Kota Dumai 2025
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Batas Indeks Disparitas (0.00 - 1.00)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={disparityThreshold}
                  onChange={(e) => setDisparityThreshold(e.target.value)}
                  className="w-full h-8 text-xs font-mono border border-gray-300 rounded-lg px-3 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                />
                <span className="text-2xs text-gray-400 mt-1 block">
                  Koefisien ketimpangan wilayah (Gini Spasial)
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: SECURITY */}
      {activeTab === 'security' && (
        <Card className="border border-gray-200/80 rounded-xl shadow-soft bg-white">
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="pb-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">
                Keamanan & Kebijakan Sistem SPBE
              </h3>
              <p className="text-xs text-gray-500">
                Konfigurasi pemeliharaan server, retensi log audit, dan notifikasi darurat
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/50">
                <Switch
                  checked={maintenanceMode}
                  onChange={setMaintenanceMode}
                  label="Mode Pemeliharaan (Maintenance Mode)"
                  description="Jika aktif, pengguna selain Administrator akan melihat layar pemberitahuan pemeliharaan sistem"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Masa Retensi Log Audit (Hari)
                  </label>
                  <select
                    value={logRetentionDays}
                    onChange={(e) => setLogRetentionDays(e.target.value)}
                    className="w-full h-8 text-xs font-medium border border-gray-300 rounded-lg px-2.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
                  >
                    <option value="90">90 Hari (3 Bulan)</option>
                    <option value="180">180 Hari (Standar Audit SPBE)</option>
                    <option value="365">365 Hari (1 Tahun Anggaran)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Email Notifikasi Darurat Pimpinan
                  </label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full h-8 text-xs font-mono border border-gray-300 rounded-lg px-3 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: BACKUP */}
      {activeTab === 'backup' && (
        <Card className="border border-gray-200/80 rounded-xl shadow-soft bg-white">
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Pencadangan Basis Data & Pemulihan (Backup & Disaster Recovery)
                </h3>
                <p className="text-xs text-gray-500">
                  Pengarsipan dump database PostgreSQL dan file media sektoral terenkripsi
                </p>
              </div>
              <Badge variant="success" size="xs">
                Auto-Backup Aktif
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-gray-200 bg-slate-50/60 space-y-1">
                <span className="text-2xs text-gray-500 font-medium">Cadangan Terakhir:</span>
                <p className="text-xs font-bold text-gray-900 font-mono">05 Okt 2026, 03:00 WIB</p>
                <span className="text-2xs text-emerald-700 block">&bull; Ukuran Berkas: 48,2 MB</span>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 bg-slate-50/60 space-y-1">
                <span className="text-2xs text-gray-500 font-medium">Lokasi Penyimpanan:</span>
                <p className="text-xs font-bold text-gray-900">Pusat Data Nasional (PDN) Dumai</p>
                <span className="text-2xs text-blue-700 block">&bull; Enkripsi AES-256</span>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 bg-slate-50/60 flex flex-col justify-between">
                <span className="text-2xs text-gray-500 font-medium">Aksi Cepat:</span>
                <Button
                  variant="primary"
                  size="xs"
                  leftIcon={Download}
                  onClick={() =>
                    addToast({
                      type: 'success',
                      title: 'Pencadangan Dimulai',
                      message: 'Proses snapshot database sedang berjalan di background server.',
                    })
                  }
                  className="w-full text-xs shadow-2xs mt-2"
                >
                  Buat Cadangan Sekarang
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
