import React from 'react'
import {
  BrowserRouter,
  HashRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from './ProtectedRoute'
import { LoginPage } from '@/features/auth/LoginPage'
import { AccessDeniedPage } from './AccessDeniedPage'

// Feature pages
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { DataProcessingPage } from '@/features/data-processing/DataProcessingPage'
import { CategoriesPage } from '@/features/categories/CategoriesPage'
import { AnalysisPage } from '@/features/analysis/AnalysisPage'
import { DataTablePage } from '@/features/data-table/DataTablePage'
import { InsightPage } from '@/features/insight/InsightPage'
import { RecommendationsPage } from '@/features/recommendations/RecommendationsPage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { ActivityPage } from '@/features/activity/ActivityPage'

// Admin pages
import { UsersPage } from '@/features/admin/UsersPage'
import { SystemLogsPage } from '@/features/admin/SystemLogsPage'
import { SettingsPage } from '@/features/admin/SettingsPage'
import { SplashScreen } from '@/components/ui/SplashScreen'

const routerMode = import.meta.env.VITE_ROUTER_MODE || 'browser'
const RouterComponent = routerMode === 'hash' ? HashRouter : BrowserRouter

export function AppRoutes() {
  return (
    <>
      <SplashScreen minDisplayTime={750} />
      <RouterComponent>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/akses-ditolak" element={<AccessDeniedPage />} />

        {/* Protected Application Routes wrapped in AppLayout */}
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          {/* Semua Role */}
          <Route path="/" element={<DashboardPage />} />
          <Route path="/data-table" element={<DataTablePage />} />
          <Route path="/insight" element={<InsightPage />} />
          <Route path="/rekomendasi" element={<RecommendationsPage />} />
          <Route path="/laporan" element={<ReportsPage />} />
          <Route path="/riwayat" element={<ActivityPage />} />

          {/* Admin & Operator Only */}
          <Route
            path="/pengolahan-data"
            element={
              <ProtectedRoute allowedRoles={['admin', 'operator']}>
                <DataProcessingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/kategori"
            element={
              <ProtectedRoute allowedRoles={['admin', 'operator']}>
                <CategoriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analisis-data"
            element={
              <ProtectedRoute allowedRoles={['admin', 'operator']}>
                <AnalysisPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Only */}
          <Route
            path="/pengguna"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/log-sistem"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <SystemLogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pengaturan"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Catch-all redirect to / */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </RouterComponent>
    </>
  )
}
