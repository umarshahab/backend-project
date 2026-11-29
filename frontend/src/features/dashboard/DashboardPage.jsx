import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Sparkles,
  Quote,
  Users,
  BookOpen,
  Briefcase,
  Heart,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Layers,
  HeartPulse,
} from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { dashboardApi, geoApi } from '@/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { AreaTrendChart } from '@/components/charts/AreaTrendChart'
import { MapChoropleth } from '@/components/map/MapChoropleth'
import { MapLegend } from '@/components/map/MapLegend'
import { cn } from '@/utils/cn'
import { MLSummaryCard } from './MLSummaryCard'

const kpiIcons = {
  users: Users,
  'book-open': BookOpen,
  briefcase: Briefcase,
  heart: Heart,
}

const recIcons = [Users, BookOpen, HeartPulse]

export function DashboardPage() {
  const { user } = useAuthStore()
  const { isAppLoaded } = useUIStore()
  const [hasEntered, setHasEntered] = useState(isAppLoaded)
  const [selectedYear, setSelectedYear] = useState('2025')

  // Smooth entrance synchronization
  React.useEffect(() => {
    if (isAppLoaded) {
      setHasEntered(true)
    } else {
      const fallback = setTimeout(() => setHasEntered(true), 800)
      return () => clearTimeout(fallback)
    }
  }, [isAppLoaded])

  // Queries
  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: dashboardApi.getSummary,
  })

  const trendQuery = useQuery({
    queryKey: ['dashboard-trend'],
    queryFn: dashboardApi.getTrend,
  })

  const correlationQuery = useQuery({
    queryKey: ['dashboard-correlation'],
    queryFn: dashboardApi.getCorrelation,
  })

  const topInsightQuery = useQuery({
    queryKey: ['dashboard-top-insight'],
    queryFn: dashboardApi.getTopInsight,
  })

  const recommendationsQuery = useQuery({
    queryKey: ['dashboard-recommendations'],
    queryFn: dashboardApi.getRecommendations,
  })

  const mapDataQuery = useQuery({
    queryKey: ['dashboard-map', selectedYear],
    queryFn: () => dashboardApi.getMapData({ tahun: selectedYear }),
  })

  const geoQuery = useQuery({
    queryKey: ['geo-kecamatan'],
    queryFn: geoApi.getKecamatanGeoJson,
    staleTime: Infinity,
  })

  return (
    <div className="space-y-6">
      {/* 1. Welcome Banner matching PDF Page 2 with smooth entrance */}
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#2160A6] via-[#1B4F8B] to-[#163F70] text-white p-6 sm:p-8 shadow-lg transition-all duration-300',
          hasEntered ? 'animate-hero-entrance' : 'opacity-0'
        )}
      >
        <div className="absolute right-0 top-0 -mt-8 -mr-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 -mb-10 w-48 h-48 bg-blue-300/10 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-white text-xs font-medium mb-3 backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Executive Analytics Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
              Selamat Datang, {user?.name || 'Admin'}!
            </h1>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              Dashboard terpadu SI TUAH menyajikan ringkasan serta analisis mendalam terkait tingkat
              kemiskinan di seluruh wilayah Dumai untuk periode tahun anggaran berjalan.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3 bg-white/10 backdrop-blur-md px-5 py-4 rounded-xl border border-white/15 text-right self-start md:self-center">
            <Quote className="w-6 h-6 text-amber-300 shrink-0 opacity-80" />
            <div className="text-left">
              <p className="text-xs font-semibold text-white tracking-wide">&ldquo;Data akurat, kebijakan tepat&rdquo;</p>
              <p className="text-[10px] text-blue-200">Diskominfo & Bappeda Kota Dumai</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. 4 Kartu KPI with staggered cascade */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryQuery.isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="p-4">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32 mb-2" />
                <Skeleton className="h-3 w-40" />
              </Card>
            ))
          : summaryQuery.isError
          ? (
              <div className="col-span-full">
                <ErrorState onRetry={() => summaryQuery.refetch()} />
              </div>
            )
          : summaryQuery.data?.kpi?.map((kpi, idx) => {
              const Icon = kpiIcons[kpi.icon] || Users
              const colorClasses = {
                rose: 'border-l-rose-500 bg-rose-50 text-rose-600',
                blue: 'border-l-blue-500 bg-blue-50 text-blue-600',
                emerald: 'border-l-emerald-500 bg-emerald-50 text-emerald-600',
                amber: 'border-l-amber-500 bg-amber-50 text-amber-600',
              }[kpi.color] || 'border-l-primary bg-blue-50 text-primary'

              const staggerClass = ['stagger-1', 'stagger-2', 'stagger-3', 'stagger-4'][idx % 4]

              return (
                <Card
                  key={kpi.id}
                  className={cn(
                    `border-l-4 transition-all duration-200 hover:shadow-card-hover ${colorClasses.split(' ')[0]}`,
                    hasEntered ? `animate-card-float ${staggerClass}` : 'opacity-0'
                  )}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-gray-500">{kpi.title}</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{kpi.value}</p>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] text-gray-500">
                        <span
                          className={`font-semibold ${
                            kpi.changeType === 'positive'
                              ? 'text-emerald-600'
                              : kpi.changeType === 'negative'
                              ? 'text-rose-600'
                              : 'text-gray-600'
                          }`}
                        >
                          {kpi.change}
                        </span>
                        <span>{kpi.changeLabel}</span>
                      </div>
                    </div>
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${colorClasses.split(' ').slice(1).join(' ')}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                  </CardContent>
                </Card>
              )
            })}
      </div>

      {/* 3.0. Ringkasan Machine Learning */}
        <div
          className={cn(
            'transition-all duration-300',
            hasEntered ? 'animate-section-slide stagger-4' : 'opacity-0'
          )}
        >
          <MLSummaryCard />
        </div>

      {/* 3. Baris Grafik Tren & Korelasi */}
      <div
        className={cn(
          'grid grid-cols-1 lg:grid-cols-12 gap-6 transition-all duration-300',
          hasEntered ? 'animate-section-slide stagger-4' : 'opacity-0'
        )}
      >
        {/* Tren Indikator (8 Kolom) */}
        <div className="lg:col-span-8">
          <Card className="h-full flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                <CardTitle>Tren Indikator</CardTitle>
              </div>
              <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                2022 – 2025
              </span>
            </CardHeader>
            <CardContent className="p-5 flex-1 flex flex-col md:flex-row gap-6">
              {trendQuery.isLoading ? (
                <div className="flex-1 flex flex-col justify-center space-y-3 py-6">
                  <Skeleton className="h-44 w-full" />
                </div>
              ) : trendQuery.isError ? (
                <div className="flex-1">
                  <ErrorState onRetry={() => trendQuery.refetch()} />
                </div>
              ) : (
                <>
                  <div className="flex-1 min-w-0">
                    <AreaTrendChart data={trendQuery.data} height={260} />
                  </div>

                  {/* Panel Ringkasan Tren (Kanan Grafik) */}
                  <div className="w-full md:w-56 shrink-0 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-5 flex flex-col justify-center space-y-3">
                    <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-primary" /> Ringkasan Tren
                    </h4>
                    <div className="space-y-2.5">
                      {trendQuery.data?.summary?.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-2 rounded-lg bg-slate-50/80 hover:bg-slate-100/80 transition-colors border border-gray-100"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-gray-800">{item.name}</span>
                            {item.direction === 'down' ? (
                              <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">{item.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Correlation / Matriks Korelasi (4 Kolom) */}
        <div className="lg:col-span-4">
          <Card className="h-full flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-gray-100">
              <CardTitle>Correlation</CardTitle>
              <span className="text-[11px] text-gray-400">Analisis Multivariat</span>
            </CardHeader>
            <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
              {correlationQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : correlationQuery.isError ? (
                <ErrorState onRetry={() => correlationQuery.refetch()} />
              ) : (
                <>
                  <div className="overflow-hidden rounded-lg border border-gray-100">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-gray-500 font-semibold border-b border-gray-100">
                        <tr>
                          <th className="px-3 py-2">Variabel</th>
                          <th className="px-3 py-2 text-right">Korelasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 font-medium">
                        {correlationQuery.data?.matrix?.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-3 py-2 text-gray-700">{row.variable}</td>
                            <td
                              className={`px-3 py-2 text-right font-mono font-semibold ${
                                String(row.score).startsWith('+')
                                  ? 'text-rose-600'
                                  : 'text-blue-600'
                              }`}
                            >
                              {row.score}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Kartu Korelasi Tertinggi */}
                  {correlationQuery.data?.highest && (
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-rose-50 to-orange-50/50 border border-rose-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                        Korelasi Tertinggi
                      </span>
                      <div className="flex items-center justify-between mt-1 mb-1">
                        <span className="font-bold text-gray-900 text-sm">
                          {correlationQuery.data.highest.variable}
                        </span>
                        <span className="text-sm font-extrabold text-rose-600 font-mono">
                          {correlationQuery.data.highest.score}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 leading-relaxed">
                        {correlationQuery.data.highest.description}
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 4. Top Insight Alert Box */}
      {topInsightQuery.isLoading ? (
        <Skeleton className="h-16 w-full rounded-card" />
      ) : topInsightQuery.data ? (
        <div
          className={cn(
            'p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/90 to-amber-50/60 border border-blue-200/80 shadow-sm flex items-start sm:items-center gap-4 transition-all duration-300',
            hasEntered ? 'animate-section-slide stagger-5' : 'opacity-0'
          )}
        >
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm">
            <AlertTriangle className="w-5 h-5 text-amber-300" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-bold text-primary uppercase tracking-wider">
                {topInsightQuery.data.title || 'Top Insight'}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-gray-800 leading-snug">
              {topInsightQuery.data.text}
            </p>
          </div>
        </div>
      ) : null}

      {/* 5. Rekomendasi (3 Kartu Bernomor) */}
      <div
        className={cn(
          'space-y-3 transition-all duration-300',
          hasEntered ? 'animate-section-slide stagger-5' : 'opacity-0'
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-gray-900 tracking-tight">Rekomendasi Kebijakan</h3>
            <span className="text-xs text-gray-400">• Berbasis AI & Analisis Data</span>
          </div>
          <Link
            to="/rekomendasi"
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <span>Lihat Semua Rekomendasi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendationsQuery.isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="p-5">
                  <Skeleton className="h-6 w-8 mb-3" />
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-12 w-full" />
                </Card>
              ))
            : recommendationsQuery.data?.map((rec, idx) => {
                const Icon = recIcons[idx % recIcons.length] || Users
                return (
                  <Link
                    key={rec.number || idx}
                    to="/rekomendasi"
                    className="group focus:outline-none"
                  >
                    <Card
                      hover
                      className="p-5 h-full flex flex-col justify-between border-t-2 border-t-primary/70 group-hover:border-primary transition-all duration-200"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="w-7 h-7 rounded-full bg-blue-50 text-primary text-xs font-bold flex items-center justify-center border border-blue-200/60">
                            {rec.number || idx + 1}
                          </span>
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                            <Icon className="w-4 h-4" />
                          </div>
                        </div>
                        <h4 className="text-sm font-semibold text-gray-900 group-hover:text-primary transition-colors leading-snug">
                          {rec.title}
                        </h4>
                        <p className="text-xs text-gray-500 mt-2 leading-relaxed line-clamp-3">
                          {rec.description}
                        </p>
                      </div>
                      <div className="pt-4 mt-2 border-t border-gray-100 flex items-center justify-between text-[11px] font-semibold text-primary">
                        <span>Detail Implementasi</span>
                        <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                      </div>
                    </Card>
                  </Link>
                )
              })}
        </div>
      </div>

      {/* 6. Peta Sebaran Tingkat Kemiskinan Leaflet Choropleth */}
      <Card
        className={cn(
          'overflow-hidden transition-all duration-300',
          hasEntered ? 'animate-section-slide stagger-6' : 'opacity-0'
        )}
      >
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg">Peta Sebaran Tingkat Kemiskinan</CardTitle>
            <p className="text-xs text-gray-500 mt-0.5">
              Peta spasial choropleth 7 kecamatan Kota Dumai dengan indikator prioritas intervensi
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-gray-600">Tahun Anggaran:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer shadow-xs"
            >
              <option value="2025">2025 (Terbaru)</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2021">2021</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          <div className="relative">
            {mapDataQuery.isLoading || geoQuery.isLoading ? (
              <div className="h-[480px] w-full flex flex-col items-center justify-center bg-slate-50 rounded-xl space-y-3">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-gray-500 font-medium">Memuat peta spasial Kota Dumai...</p>
              </div>
            ) : mapDataQuery.isError || geoQuery.isError ? (
              <div className="h-[480px] flex items-center justify-center">
                <ErrorState
                  message="Gagal memuat batas wilayah atau data spasial kemiskinan."
                  onRetry={() => {
                    geoQuery.refetch()
                    mapDataQuery.refetch()
                  }}
                />
              </div>
            ) : (
              <div className="relative">
                <MapChoropleth
                  geojson={geoQuery.data}
                  wilayahData={mapDataQuery.data?.wilayah || []}
                  selectedYear={selectedYear}
                  height="480px"
                />

                {/* Floating Map Legend Overlay in Bottom Right */}
                <div className="absolute bottom-4 right-4 z-20 hidden sm:block">
                  <MapLegend wilayahList={mapDataQuery.data?.wilayah || []} />
                </div>
              </div>
            )}
          </div>

          {/* Mobile Legend (Shown below map on smaller screens) */}
          <div className="mt-4 sm:hidden">
            <MapLegend wilayahList={mapDataQuery.data?.wilayah || []} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
