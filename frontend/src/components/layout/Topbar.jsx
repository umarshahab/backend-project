import React, { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Bell, LogOut, ShieldCheck, ChevronDown, Check, Menu } from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { DumaiLogo } from './DumaiBrand'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'

export function Topbar() {
  const { user, logout, switchMockRole } = useAuthStore()
  const { sidebarOpen, toggleSidebar, globalSearchQuery, setGlobalSearchQuery } = useUIStore()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const dropdownRef = useRef(null)
  const notifRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    setDropdownOpen(false)
    await logout()
    navigate('/login')
  }

  const roleLabels = {
    admin: 'Administrator',
    operator: 'Operator Bappeda',
    viewer: 'Pimpinan Daerah',
  }

  return (
    <header className="sticky top-0 z-30 h-16 bg-primary text-white shadow-md flex items-center justify-between px-4 lg:px-6">
      {/* Left: Single elegant icon button & Brand Logo */}
      <div className="flex items-center gap-3 lg:gap-4">
        <button
          onClick={toggleSidebar}
          aria-label={sidebarOpen ? 'Tutup menu sidebar' : 'Buka menu sidebar'}
          title={sidebarOpen ? 'Tutup Sidebar' : 'Buka Sidebar'}
          className={cn(
            'p-2 rounded-xl transition-all duration-200 select-none flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
            sidebarOpen
              ? 'bg-white/20 text-white shadow-inner ring-1 ring-white/25'
              : 'bg-white/10 text-white hover:bg-white/20 hover:scale-105 active:scale-95'
          )}
        >
          <Menu className="w-5 h-5 transition-transform duration-200" />
        </button>

        {/* SI TUAH Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <DumaiLogo variant="white" className="w-8 h-8" />
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-base sm:text-lg leading-none text-white flex items-center gap-1.5">
              SI TUAH
              <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-white/20 text-white rounded">
                KOTA DUMAI
              </span>
            </span>
            <span className="text-[11px] text-white/80 font-normal leading-tight hidden md:inline-block mt-0.5">
              Sistem Informasi Terpadu untuk Analitik dan Hasil
            </span>
          </div>
        </Link>
      </div>

      {/* Center: Global Search Bar */}
      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <div className="relative">
          <Search className="w-4 h-4 text-white/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={globalSearchQuery}
            onChange={(e) => setGlobalSearchQuery(e.target.value)}
            placeholder="Cari data, laporan, atau kecamatan…"
            className="w-full pl-9 pr-4 py-2 bg-white/15 hover:bg-white/20 focus:bg-white text-white focus:text-gray-900 placeholder:text-white/60 focus:placeholder:text-gray-400 rounded-full text-xs transition-all duration-200 outline-none border border-white/20 focus:border-white shadow-inner"
          />
        </div>
      </div>

      {/* Right: Notifications & User Profile Menu */}
      <div className="flex items-center gap-2 lg:gap-3">
        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            aria-label="Notifikasi sistem"
            className="relative p-2 rounded-full text-white/90 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 border-2 border-primary rounded-full" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 text-gray-800 animate-in fade-in slide-in-from-top-1">
              <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-900">Notifikasi Terkini</span>
                <span className="text-[10px] text-primary cursor-pointer hover:underline">Tandai dibaca</span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                <div className="p-3 hover:bg-gray-50 transition-colors text-xs">
                  <p className="font-medium text-gray-800">Sinkronisasi SIDATIN berhasil</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">142 data kependudukan Dumai diperbarui.</p>
                  <span className="text-[10px] text-gray-400 mt-1 block">10 menit lalu</span>
                </div>
                <div className="p-3 hover:bg-gray-50 transition-colors text-xs">
                  <p className="font-medium text-gray-800">Rekomendasi Kebijakan Baru</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">AI mendeteksi anomali di Dumai Barat.</p>
                  <span className="text-[10px] text-gray-400 mt-1 block">1 jam lalu</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill & Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full hover:bg-white/10 transition-colors text-left"
          >
            <img
              src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dumai'}
              alt={user?.name || 'User Avatar'}
              className="w-8 h-8 rounded-full border border-white/30 object-cover bg-white"
            />
            <div className="hidden md:flex flex-col">
              <span className="text-xs font-semibold text-white leading-tight">
                {user?.name || 'Admin SI TUAH'}
              </span>
              <span className="text-[10px] text-white/70 capitalize leading-none">
                {roleLabels[user?.role] || user?.role || 'Pengguna'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-white/70 ml-0.5 hidden sm:block" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 text-gray-800 animate-in fade-in slide-in-from-top-1">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-900">{user?.name}</p>
                <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  <Badge variant="info" size="sm">
                    {user?.role?.toUpperCase()}
                  </Badge>
                  <span className="text-[10px] text-gray-400">{user?.instansi || 'Kota Dumai'}</span>
                </div>
              </div>

              {/* Mock Role Switcher (Convenient for Pair-Review) */}
              <div className="px-3 py-2 border-b border-gray-100 bg-slate-50/70">
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5 px-1 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-primary" /> Ganti Role (Testing)
                </p>
                <div className="space-y-1">
                  {['admin', 'operator', 'viewer'].map((role) => (
                    <button
                      key={role}
                      onClick={() => {
                        switchMockRole(role)
                        setDropdownOpen(false)
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-white text-gray-700 transition-colors"
                    >
                      <span className="capitalize">{roleLabels[role]}</span>
                      {user?.role === role && <Check className="w-3.5 h-3.5 text-primary" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-1">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar dari Sistem (Logout)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
