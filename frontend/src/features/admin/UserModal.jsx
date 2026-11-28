import React, { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'

const userCreateSchema = z.object({
  name: z.string().min(3, 'Nama minimal 3 karakter').max(60, 'Maksimal 60 karakter'),
  email: z.string().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  role: z.enum(['admin', 'operator', 'viewer']),
  instansi: z.string().min(2, 'Instansi wajib diisi'),
  jabatan: z.string().min(2, 'Jabatan wajib diisi'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').optional().or(z.literal('')),
})

export function UserModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  isLoading = false,
}) {
  const isEditing = Boolean(initialData?.id)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(userCreateSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'operator',
      instansi: 'Diskominfo Kota Dumai',
      jabatan: 'Staff Analis Data Sektoral',
      password: '',
    },
  })

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        email: initialData.email || '',
        role: initialData.role || 'operator',
        instansi: initialData.instansi || '',
        jabatan: initialData.jabatan || '',
        password: '',
      })
    } else {
      reset({
        name: '',
        email: '',
        role: 'operator',
        instansi: 'Diskominfo Kota Dumai',
        jabatan: 'Staff Analis Data Sektoral',
        password: '',
      })
    }
  }, [initialData, reset, isOpen])

  const handleFormSubmit = (data) => {
    // If editing and password is empty, omit password
    const payload = { ...data }
    if (isEditing && !payload.password) {
      delete payload.password
    }
    onSubmit(payload)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Ubah Informasi Pengguna' : 'Tambah Pengguna Baru'}
      description="Daftarkan akun aparatur sipil atau pimpinan untuk mengakses platform SI TUAH."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Nama Lengkap */}
        <div>
          <label className="form-label" htmlFor="user-name">
            Nama Lengkap & Gelar <span className="text-rose-500">*</span>
          </label>
          <input
            id="user-name"
            type="text"
            placeholder="Contoh: Rian Pratama, S.Kom"
            className="form-input"
            {...register('name')}
          />
          {errors.name && (
            <p className="text-xs text-rose-600 mt-1 font-medium">{errors.name.message}</p>
          )}
        </div>

        {/* Email Instansi */}
        <div>
          <label className="form-label" htmlFor="user-email">
            Email Instansi Kedinasan <span className="text-rose-500">*</span>
          </label>
          <input
            id="user-email"
            type="email"
            placeholder="nama@dumai.go.id"
            className="form-input"
            {...register('email')}
          />
          {errors.email && (
            <p className="text-xs text-rose-600 mt-1 font-medium">{errors.email.message}</p>
          )}
        </div>

        {/* Role & Instansi Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="form-label" htmlFor="user-role">
              Hak Akses (Role) <span className="text-rose-500">*</span>
            </label>
            <select id="user-role" className="form-input" {...register('role')}>
              <option value="admin">Administrator (Akses Penuh)</option>
              <option value="operator">Operator (Kelola & Olah Data)</option>
              <option value="viewer">Viewer (Eksekutif / Lihat Dashboard)</option>
            </select>
          </div>

          <div>
            <label className="form-label" htmlFor="user-instansi">
              Instansi / OPD <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-instansi"
              type="text"
              placeholder="Contoh: Bappeda Dumai"
              className="form-input"
              {...register('instansi')}
            />
            {errors.instansi && (
              <p className="text-xs text-rose-600 mt-1 font-medium">{errors.instansi.message}</p>
            )}
          </div>
        </div>

        {/* Jabatan */}
        <div>
          <label className="form-label" htmlFor="user-jabatan">
            Jabatan Kedinasan <span className="text-rose-500">*</span>
          </label>
          <input
            id="user-jabatan"
            type="text"
            placeholder="Contoh: Kepala Bidang Statistik Sektoral"
            className="form-input"
            {...register('jabatan')}
          />
          {errors.jabatan && (
            <p className="text-xs text-rose-600 mt-1 font-medium">{errors.jabatan.message}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label className="form-label" htmlFor="user-password">
            Kata Sandi {isEditing ? '(Opsional - Kosongkan jika tidak diubah)' : '*'}
          </label>
          <input
            id="user-password"
            type="password"
            placeholder={isEditing ? '••••••••' : 'Minimal 6 karakter'}
            className="form-input"
            {...register('password')}
          />
          {errors.password && (
            <p className="text-xs text-rose-600 mt-1 font-medium">{errors.password.message}</p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-gray-100">
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={isLoading}>
            Batal
          </Button>
          <Button variant="primary" size="sm" type="submit" loading={isLoading}>
            {isEditing ? 'Simpan Perubahan' : 'Tambahkan Pengguna'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
