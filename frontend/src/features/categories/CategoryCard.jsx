import React from 'react'
import {
  Users,
  CreditCard,
  Activity,
  BookOpen,
  MapPin,
  Globe,
  Shield,
  Database,
  FileSpreadsheet,
  Calendar,
  Edit2,
  Trash2,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { formatDate } from '@/utils/formatters'

const iconMap = {
  users: Users,
  'credit-card': CreditCard,
  activity: Activity,
  'book-open': BookOpen,
  'map-pin': MapPin,
  globe: Globe,
  shield: Shield,
  database: Database,
}

const colorMap = {
  users: 'bg-blue-50 text-blue-600 border-blue-100',
  'credit-card': 'bg-emerald-50 text-emerald-600 border-emerald-100',
  activity: 'bg-rose-50 text-rose-600 border-rose-100',
  'book-open': 'bg-indigo-50 text-indigo-600 border-indigo-100',
  'map-pin': 'bg-amber-50 text-amber-600 border-amber-100',
  globe: 'bg-teal-50 text-teal-600 border-teal-100',
  shield: 'bg-purple-50 text-purple-600 border-purple-100',
  database: 'bg-cyan-50 text-cyan-600 border-cyan-100',
}

export function CategoryCard({ category, onEdit, onDelete }) {
  const IconComponent = iconMap[category.icon] || Database
  const colorStyle = colorMap[category.icon] || 'bg-blue-50 text-primary border-blue-100'

  const statusVariant = {
    Aktif: 'success',
    Perbaikan: 'warning',
    Draft: 'neutral',
  }[category.status] || 'neutral'

  return (
    <Card hover className="flex flex-col justify-between h-full border border-surface-border group">
      <CardContent className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header: Icon, Badge, and Action buttons */}
          <div className="flex items-start justify-between gap-3 mb-3.5">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-xs ${colorStyle}`}>
              <IconComponent className="w-5 h-5" />
            </div>

            <div className="flex items-center gap-1.5">
              <Badge variant={statusVariant}>{category.status}</Badge>

              <button
                type="button"
                onClick={() => onEdit(category)}
                className="p-1 text-gray-400 hover:text-primary rounded-md hover:bg-slate-100 transition-colors"
                title="Ubah Kategori"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(category)}
                className="p-1 text-gray-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors"
                title="Hapus Kategori"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Title & Description */}
          <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition-colors leading-snug mb-1.5">
            {category.name}
          </h3>
          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
            {category.description || 'Tidak ada deskripsi rinci untuk kategori sektoral ini.'}
          </p>
        </div>

        {/* Footer Statistics */}
        <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
          <div className="flex items-center gap-1.5 font-medium text-gray-700">
            <FileSpreadsheet className="w-3.5 h-3.5 text-gray-400" />
            <span>{category.total_files || 0} Berkas Terdaftar</span>
          </div>

          <div className="flex items-center gap-1 text-gray-400">
            <Calendar className="w-3 h-3" />
            <span>{formatDate(category.updated_at)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
