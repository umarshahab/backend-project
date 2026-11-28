import React from 'react'
import { Eye, Trash2, CheckCheck, FileText } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'

export function DatasetPreview({
  previewData,
  isLoading,
  isError,
  onRetry,
  onProcess,
  onDelete,
  isProcessing,
  datasetName,
  datasetStatus,
}) {
  return (
    <Card className="flex flex-col h-full border border-surface-border">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold text-gray-900">
              Pratinjau Data Sampel (5 Baris Pertama)
            </CardTitle>
            <p className="text-[11px] text-gray-500 font-normal">
              {datasetName ? `Berkas: ${datasetName}` : 'Pilih berkas dari antrean di samping'}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        {previewData && (
          <div className="flex items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              leftIcon={Trash2}
              onClick={onDelete}
              disabled={isProcessing}
            >
              Hapus Berkas
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={CheckCheck}
              onClick={onProcess}
              loading={isProcessing}
              disabled={datasetStatus === 'success'}
            >
              {datasetStatus === 'success' ? 'Sudah Diproses' : 'Proses & Simpan Data'}
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-0 flex-1 flex flex-col justify-center">
        {isLoading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState message="Gagal memuat pratinjau data sampel." onRetry={onRetry} />
          </div>
        ) : !previewData ? (
          <div className="p-8 text-center text-gray-400 flex flex-col items-center">
            <FileText className="w-10 h-10 mb-2 stroke-[1.5]" />
            <p className="text-xs">Tidak ada data pratinjau yang dipilih.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-gray-600 font-semibold border-b border-gray-100 uppercase tracking-wider text-[10px]">
                <tr>
                  {previewData.columns?.map((col, idx) => (
                    <th
                      key={idx}
                      className={`px-4 py-3 ${
                        col.toLowerCase().includes('jumlah') || col.toLowerCase().includes('no')
                          ? 'text-right'
                          : ''
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {previewData.rows?.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-4 py-2.5 text-right font-mono text-gray-500">{row.no}</td>
                    <td className="px-4 py-2.5 font-semibold text-gray-900">{row.kecamatan}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-gray-800">{row.jml_penduduk}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-rose-600 font-semibold">
                      {row.jml_miskin}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-gray-600">{row.tahun}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
