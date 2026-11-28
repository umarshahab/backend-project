import React, { useState, useEffect } from 'react'
import { DumaiLogo } from '@/components/layout/DumaiBrand'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'

export function SplashScreen({ minDisplayTime = 700, onFinished }) {
  const [visible, setVisible] = useState(true)
  const [fading, setFading] = useState(false)
  const [progress, setProgress] = useState(20)
  const { setAppLoaded } = useUIStore()

  useEffect(() => {
    // Smooth progress animation
    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) {
          clearInterval(progressTimer)
          return 95
        }
        return prev + Math.floor(Math.random() * 22 + 12)
      })
    }, 90)

    // Complete loader after minimum display time with coordinated smooth page reveal
    const timer = setTimeout(() => {
      setProgress(100)
      setFading(true)
      // Signal the dashboard/page underneath to trigger its smooth entrance sequence
      setAppLoaded(true)

      setTimeout(() => {
        setVisible(false)
        if (onFinished) onFinished()
      }, 550) // smooth fade transition duration
    }, minDisplayTime)

    return () => {
      clearInterval(progressTimer)
      clearTimeout(timer)
    }
  }, [minDisplayTime, onFinished, setAppLoaded])

  if (!visible) return null

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center select-none bg-gradient-to-b from-[#18467D] via-[#2160A6] to-[#123157] text-white transition-all duration-500 ease-out transform',
        fading
          ? 'opacity-0 scale-105 pointer-events-none filter blur-xs'
          : 'opacity-100 scale-100'
      )}
    >
      {/* Background ambient lighting effects */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* Center Branding Block */}
      <div className="flex flex-col items-center text-center px-4 relative z-10 max-w-sm">
        {/* Animated Emblem */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-white/20 animate-ping opacity-30 scale-125 duration-1000" />
          <div className="relative w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-2xl transition-transform duration-300">
            <DumaiLogo variant="white" className="w-12 h-12" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-extrabold tracking-tight text-white mb-1.5 flex items-center gap-2">
          <span>SI TUAH</span>
          <span className="px-2 py-0.5 text-[10px] font-bold bg-white/20 text-white rounded-md tracking-wider">
            KOTA DUMAI
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-xs text-blue-100/80 max-w-xs font-normal leading-relaxed mb-8">
          Sistem Informasi Terpadu untuk Analitik dan Hasil
        </p>

        {/* Modern Slim Progress Bar */}
        <div className="w-64 space-y-2">
          <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden p-0.5 backdrop-blur-sm border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-amber-300 via-cyan-300 to-white rounded-full transition-all duration-200 ease-out shadow-sm"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-blue-200/80 font-medium">
            <span>Menyiapkan dashboard eksekutif...</span>
            <span className="font-mono">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-8 text-center text-[11px] text-blue-200/60 font-medium tracking-wide">
        Dinas Komunikasi, Informatika, Statistik dan Persandian Kota Dumai
      </div>
    </div>
  )
}
