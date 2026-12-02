import React from 'react'
import { Layers, Building2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function InsightSectorBreakdown({ temuanSektor = [] }) {
  const findings = Array.isArray(temuanSektor) ? temuanSektor : []

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-primary" />
          <div>
            <h2 className="text-sm font-semibold text-gray-900 tracking-tight">
              Temuan Kunci Sektoral & OPD Penanggung Jawab
            </h2>
            <p className="text-xs text-gray-500">
              Sintesis indikator lintas bidang dari model analitik dan database Kota Dumai
            </p>
          </div>
        </div>
        <Badge variant="neutral" size="xs">{findings.length} Bidang Sektoral</Badge>
      </div>

      {findings.length === 0 ? (
        <Card className="border border-gray-200/80 rounded-xl bg-white">
          <CardContent className="p-6 text-center text-xs text-gray-500">
            Belum ada temuan untuk filter kategori yang dipilih.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {findings.map((item, idx) => (
            <Card
              key={`${item.kategori}-${idx}`}
              className="border border-gray-200/80 rounded-xl hover:shadow-card-hover transition-all duration-200 bg-white flex flex-col justify-between h-full shadow-2xs"
            >
              <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full flex-1 space-y-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-2xs font-semibold text-blue-700 bg-blue-50/80 border border-blue-100 px-2.5 py-0.5 rounded-full">
                      {item.sektorLabel || item.kategori}
                    </span>
                    <Badge variant={item.badge || 'neutral'} size="xs">
                      Prioritas {item.prioritas}
                    </Badge>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1 leading-snug">
                      {item.judul}
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {item.deskripsi}
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-1.5 truncate">
                    <Building2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="font-medium text-gray-700 truncate">{item.opd}</span>
                  </div>
                  <div className="font-bold text-gray-900 font-mono shrink-0 ml-2 text-xs bg-gray-50 border border-gray-200/80 px-2 py-0.5 rounded-md">
                    {item.statUtama}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
