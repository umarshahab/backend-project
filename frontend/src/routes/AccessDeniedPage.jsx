import React from 'react'
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/useAuthStore'

export function AccessDeniedPage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-card border border-rose-100 shadow-xl p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-100">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-2">Akses Ditolak (403)</h2>
        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
          Akun Anda dengan role{' '}
          <span className="font-semibold text-rose-700 capitalize bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
            {user?.role || 'Pengguna'}
          </span>{' '}
          tidak memiliki izin untuk mengakses halaman ini. Halaman ini memerlukan hak akses yang lebih tinggi.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            variant="secondary"
            onClick={() => navigate(-1)}
            leftIcon={ArrowLeft}
            size="md"
          >
            Kembali
          </Button>
          <Link to="/">
            <Button variant="primary" leftIcon={Home} size="md">
              Ke Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
