import React, { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import { Topbar } from './Topbar'
import { Sidebar } from './Sidebar'
import { Footer } from './Footer'
import { ToastContainer } from '@/components/ui/Toast'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'

export function AppLayout() {
  const { sidebarOpen } = useUIStore()
  const location = useLocation()
  const mainRef = useRef(null)
  const contentRef = useRef(null)
  const lenisRef = useRef(null)
  const [routeProgress, setRouteProgress] = useState(false)

  // Inisialisasi Lenis Smooth Momentum Scroll dengan proteksi anti-macet (ResizeObserver)
  useEffect(() => {
    if (typeof window === 'undefined' || !mainRef.current || !contentRef.current) return

    let lenisInstance = null

    try {
      lenisInstance = new Lenis({
        wrapper: mainRef.current,
        content: contentRef.current,
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.2,
        autoRaf: true,
        autoResize: true,
        allowNestedScroll: true,
        // Proteksi: cegah pembajakan scroll jika kursor berada di dalam modal, tabel, atau dropdown
        prevent: (node) => {
          return Boolean(
            node.closest('[data-lenis-prevent]') ||
            node.closest('.overflow-y-auto:not(main)') ||
            node.closest('.overflow-x-auto') ||
            node.closest('.leaflet-container') ||
            node.closest('textarea') ||
            node.closest('select')
          )
        },
      })

      lenisRef.current = lenisInstance
    } catch {
      // Fallback diam jika environment tidak mendukung (misal unit test)
    }

    // ResizeObserver dinamis: selalu update kalkulasi tinggi setiap ada perubahan konten/DOM
    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined' && contentRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (lenisInstance) {
          lenisInstance.resize()
        }
      })
      resizeObserver.observe(contentRef.current)
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect()
      }
      if (lenisInstance) {
        try {
          lenisInstance.destroy()
        } catch {
          // ignore
        }
      }
      lenisRef.current = null
    }
  }, [])

  // Reset scroll ke atas dan sinkronkan tinggi setiap kali navigasi rute berubah
  useEffect(() => {
    setRouteProgress(true)
    const timer = setTimeout(() => {
      setRouteProgress(false)
    }, 400)

    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true })
      // Beri sedikit jeda mikro agar DOM halaman baru sudah terukur sempurna
      requestAnimationFrame(() => {
        lenisRef.current?.resize()
      })
    } else if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'instant' })
    }

    return () => clearTimeout(timer)
  }, [location.pathname])

  // Sinkronkan dimensi saat sidebar dibuka/tutup
  useEffect(() => {
    if (lenisRef.current) {
      const resizeTimer = setTimeout(() => {
        lenisRef.current?.resize()
      }, 300)
      return () => clearTimeout(resizeTimer)
    }
  }, [sidebarOpen])

  return (
    <div className="h-screen flex flex-col bg-surface-bg text-body-dark overflow-hidden relative">
      {/* Route landing progress bar */}
      {routeProgress && (
        <div className="absolute top-0 left-0 right-0 h-[2.5px] z-50 pointer-events-none overflow-hidden">
          <div className="h-full bg-gradient-to-r from-amber-400 via-cyan-400 to-primary shadow-[0_0_12px_rgba(33,96,166,0.8)] route-progress-bar" />
        </div>
      )}

      {/* Topbar fixed at top */}
      <Topbar />

      {/* Main viewport area */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Sidebar static on the left */}
        <Sidebar />

        {/* Content area with Lenis smooth scrolling */}
        <main
          ref={mainRef}
          className="flex-1 min-w-0 h-full overflow-y-auto px-4 py-4 md:px-6 md:py-5 transition-all duration-300 relative select-text"
        >
          <div
            ref={contentRef}
            className={cn(
              'mx-auto transition-all duration-300 min-h-[calc(100vh-6rem)] flex flex-col justify-between page-landing pb-8',
              sidebarOpen ? 'max-w-7xl' : 'max-w-[1600px] w-full'
            )}
          >
            <div className="flex-1 space-y-6">
              <Outlet />
            </div>
            <Footer />
          </div>
        </main>
      </div>

      <ToastContainer />
    </div>
  )
}
