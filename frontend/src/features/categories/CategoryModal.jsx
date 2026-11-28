import React, { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Users,
  CreditCard,
  Activity,
  BookOpen,
  MapPin,
  Globe,
  Shield,
  Database,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'

const AVAILABLE_ICONS = [
  { id: 'users', label: 'Demografi / Warga', icon: Users },
  { id: 'credit-card', label: 'Ekonomi & Keuangan', icon: CreditCard },
  { id: 'activity', label: 'Kesehatan & Medis', icon: Activity },
  { id: 'book-open', label: 'Pendidikan', icon: BookOpen },
  { id: 'map-pin', label: 'Infrastruktur / Wilayah', icon: MapPin },
  { id: 'globe', label: 'Lingkungan / Pesisir', icon: Globe },
  { id: 'shield', label: 'Keamanan / Tata Kelola', icon: Shield },
  { id: 'database', label: 'Data Umum', icon: Database },
]

const categorySchema = z.object({
  name: z.string().min(3, 'Nama kategori minimal 3 karakter').max(50, 'Maksimal 50 karakter'),
  description: z.string().max(255, 'Maksimal 255 karakter').optional(),
  icon: z.string().min(1, 'Pilih ikon kategori'),
  status: z.enum(['Aktif', 'Perbaikan', 'Draft']),
})

export function CategoryModal({ isOpen, onClose, onSubmit, initialData = null, isLoading = false }) {
  const isEditing = Boolean(initialData?.id)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      description: '',
      icon: 'users',
      status: 'Aktif',
    },
  })

  const selectedIcon = watch('icon')

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        description: initialData.description || '',
        icon: initialData.icon || 'users',
        status: initialData.status || 'Aktif',
      })
    } else {
      reset({
        name: '',
        description: '',
        icon: 'users',
        status: 'Aktif',
      })
    }
  }, [initialData, reset, isOpen])

  const handleFormSubmit = (data) => {
    onSubmit(data)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Ubah Kategori Sektoral' : 'Tambah Kategori Sektoral Baru'}
      description="Kelompokkan dataset analitik ke dalam klasifikasi sektor pemerintahan yang terstruktur."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Nama Kategori */}
        <div>
          <label className="form-label" htmlFor="name">
            Nama Kategori Sektor <span className="text-rose-500">*</span>
          </label>
          <input
            id="name"
            type="text"
            placeholder="Contoh: Kependudukan & Catatan Sipil"
            className="form-input"
            {...register('name')}
          />
          {errors.name && (
            <p className="text-xs text-rose-600 mt-1 font-medium">{errors.name.message}</p>
          )}
        </div>

        {/* Deskripsi */}
        <div>
          <label className="form-label" htmlFor="description">
            Deskripsi Kategori
          </label>
          <textarea
            id="description"
            rows={3}
            placeholder="Jelaskan cakupan data yang masuk ke dalam kategori ini..."
            className="form-input resize-none"
            {...register('description')}
          />
          {errors.description && (
            <p className="text-xs text-rose-600 mt-1 font-medium">{errors.description.message}</p>
          )}
        </div>

        {/* Pilihan Ikon */}
        <div>
          <label className="form-label">Pilih Simbol Sektor</label>
          <div className="grid grid-cols-4 gap-2">
            {AVAILABLE_ICONS.map((item) => {
              const Icon = item.icon
              const isSelected = selectedIcon === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setValue('icon', item.id)}
                  className={cn(
                    'p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center',
                    isSelected
                      ? 'border-primary bg-blue-50 text-primary ring-2 ring-primary/20 shadow-xs'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-slate-50 text-gray-600'
                  )}
                  title={item.label}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="text-[10px] font-medium leading-tight truncate w-full">
                    {item.label.split(' ')[0]}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Status Kategori */}
        <div>
          <label className="form-label" htmlFor="status">
            Status Operasional
          </label>
          <select id="status" className="form-input" {...register('status')}>
            <option value="Aktif">Aktif (Dapat Digunakan dalam Dataset)</option>
            <option value="Perbaikan">Perbaikan (Dalam Evaluasi Validasi)</option>
            <option value="Draft">Draft (Arsip Belum Dipublikasikan)</option>
          </select>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-gray-100">
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={isLoading}>
            Batal
          </Button>
          <Button variant="primary" size="sm" type="submit" loading={isLoading}>
            {isEditing ? 'Simpan Perubahan' : 'Tambahkan Kategori'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
