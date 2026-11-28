import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Edit2, Trash2, Mail, Building2, Briefcase, RefreshCw, X, Users } from 'lucide-react'
import { usersApi } from '@/api'
import { useUIStore } from '@/store/useUIStore'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { UserModal } from './UserModal'

export function UsersPage() {
  const queryClient = useQueryClient()
  const { addToast } = useUIStore()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRole, setSelectedRole] = useState('Semua')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState(null)

  // Query users from API
  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: usersApi.getAll,
  })

  const users = useMemo(
    () => usersQuery.data?.results || [],
    [usersQuery.data?.results]
  )

  // Filter users by search and role
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.instansi && u.instansi.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchRole =
        selectedRole === 'Semua' || u.role.toLowerCase() === selectedRole.toLowerCase()

      return matchSearch && matchRole
    })
  }, [users, searchQuery, selectedRole])

  // Role counts
  const roleCounts = useMemo(() => {
    const counts = { Semua: users.length, Admin: 0, Operator: 0, Viewer: 0 }
    users.forEach((u) => {
      const r = u.role?.toLowerCase()
      if (r === 'admin') counts.Admin++
      else if (r === 'operator') counts.Operator++
      else if (r === 'viewer') counts.Viewer++
    })
    return counts
  }, [users])

  // Mutations
  const createMutation = useMutation({
    mutationFn: usersApi.create,
    onSuccess: (newUser) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setIsModalOpen(false)
      addToast({
        type: 'success',
        title: 'Pengguna Ditambahkan',
        message: `Akun untuk "${newUser.name}" berhasil dibuat.`,
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Menambah Pengguna',
        message: 'Terjadi kesalahan sistem saat membuat akun pengguna.',
      })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => usersApi.update(id, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setIsModalOpen(false)
      setEditingUser(null)
      addToast({
        type: 'success',
        title: 'Pengguna Diperbarui',
        message: `Data akun "${updated.name}" berhasil diperbarui.`,
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Memperbarui Pengguna',
        message: 'Terjadi kesalahan saat memperbarui akun pengguna.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: usersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setDeleteDialogOpen(false)
      setUserToDelete(null)
      addToast({
        type: 'info',
        title: 'Pengguna Dihapus',
        message: 'Akun pengguna telah dihapus dari sistem SI TUAH.',
      })
    },
    onError: () => {
      addToast({
        type: 'danger',
        title: 'Gagal Menghapus',
        message: 'Tidak dapat menghapus akun pengguna saat ini.',
      })
    },
  })

  const handleOpenAdd = () => {
    setEditingUser(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (user) => {
    setEditingUser(user)
    setIsModalOpen(true)
  }

  const handlePromptDelete = (user) => {
    setUserToDelete(user)
    setDeleteDialogOpen(true)
  }

  const handleFormSubmit = (formData) => {
    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleConfirmDelete = () => {
    if (userToDelete) {
      deleteMutation.mutate(userToDelete.id)
    }
  }

  const getRoleBadgeVariant = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'danger'
      case 'operator':
        return 'info'
      case 'viewer':
        return 'success'
      default:
        return 'neutral'
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs">
              <Users className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Manajemen Pengguna
            </h1>
            <Badge variant="danger" size="xs">Khusus Admin</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Kelola akun, hak akses role (Admin, Operator, Viewer), dan profil pengguna SI TUAH
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={RefreshCw}
            onClick={() => usersQuery.refetch()}
            loading={usersQuery.isFetching}
          >
            Segarkan
          </Button>

          <Button variant="primary" size="sm" leftIcon={Plus} onClick={handleOpenAdd}>
            Tambah Pengguna
          </Button>
        </div>
      </div>

      {/* 2. Search & Role Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-card border border-surface-border shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, email, atau instansi..."
            className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-gray-200 rounded-lg text-body-dark placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Role Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto overflow-x-auto">
          {['Semua', 'Admin', 'Operator', 'Viewer'].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setSelectedRole(role)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                selectedRole === role
                  ? 'bg-white text-primary shadow-xs font-semibold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <span>{role}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  selectedRole === role
                    ? 'bg-primary/10 text-primary font-bold'
                    : 'bg-gray-200/80 text-gray-500'
                }`}
              >
                {roleCounts[role] || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. User Cards Grid */}
      {usersQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-3">
              <div className="flex gap-3">
                <Skeleton className="w-12 h-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : usersQuery.isError ? (
        <ErrorState
          message="Gagal memuat daftar pengguna sistem."
          onRetry={() => usersQuery.refetch()}
        />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          title="Pengguna Tidak Ditemukan"
          description={
            searchQuery
              ? `Tidak ada akun yang sesuai dengan pencarian "${searchQuery}".`
              : 'Belum ada pengguna pada filter ini.'
          }
          actionLabel="Tambah Pengguna Baru"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((usr) => (
            <Card key={usr.id} hover className="p-5 border border-surface-border group flex flex-col justify-between">
              <div>
                {/* Header row with avatar, name, and actions */}
                <div className="flex items-start gap-3">
                  <img
                    src={usr.avatar}
                    alt={usr.name}
                    className="w-12 h-12 rounded-full border border-gray-200 object-cover shadow-xs"
                    onError={(e) => {
                      e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(usr.name)}&background=2160A6&color=fff`
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="text-sm font-bold text-gray-900 truncate group-hover:text-primary transition-colors">
                        {usr.name}
                      </h4>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(usr)}
                          className="p-1 text-gray-400 hover:text-primary rounded hover:bg-slate-100 transition-colors"
                          title="Ubah Pengguna"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePromptDelete(usr)}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors"
                          title="Hapus Pengguna"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-1">
                      <Badge variant={getRoleBadgeVariant(usr.role)} size="sm">
                        {usr.role?.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Details List */}
                <div className="mt-4 pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-600">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{usr.email}</span>
                  </div>
                  <div className="flex items-center gap-2 truncate">
                    <Building2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate text-gray-700 font-medium">{usr.instansi || '-'}</span>
                  </div>
                  <div className="flex items-center gap-2 truncate">
                    <Briefcase className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate text-gray-500 text-[11px]">{usr.jabatan || '-'}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 4. Add / Edit User Modal */}
      <UserModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingUser(null)
        }}
        onSubmit={handleFormSubmit}
        initialData={editingUser}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* 5. Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false)
          setUserToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Hapus Akun Pengguna"
        message={`Apakah Anda yakin ingin menghapus akun pengguna "${userToDelete?.name}"? Tindakan ini akan mencabut seluruh akses pengguna ke platform SI TUAH.`}
        confirmLabel="Hapus Akun"
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
