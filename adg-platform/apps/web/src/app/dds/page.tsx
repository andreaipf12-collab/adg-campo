'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { StatusBadge } from '@/components/StatusBadge'
import { api } from '@/lib/api'
import type { IDDS, DDSStatus } from '@adg/shared'

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'DRAFT', label: 'Borrador' },
  { value: 'PENDING_REVIEW', label: 'En Revisión' },
  { value: 'APPROVED', label: 'Aprobados' },
  { value: 'REJECTED', label: 'Rechazados' },
  { value: 'EXPIRED', label: 'Expirados' },
]

export default function DdsListPage() {
  const router = useRouter()
  const [ddsList, setDdsList] = useState<IDDS[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<DDSStatus | ''>('')
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        ...(statusFilter ? { status: statusFilter } : {}),
      })
      const res = await api.get<{ data: IDDS[]; pagination: { total: number } }>(`/dds?${params}`)
      setDdsList(res.data)
      setTotal(res.pagination.total)
    } catch {
      setDdsList([])
    } finally {
      setIsLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { load() }, [load])

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Due Diligence Statements</h1>
          <p className="text-slate-500 mt-1 text-sm">{total} DDS en el sistema — EUDR 2023/1115</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-3">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { setStatusFilter(opt.value as DDSStatus | ''); setPage(1) }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                statusFilter === opt.value
                  ? 'bg-primary-900 text-white border-primary-900'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-primary-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : ddsList.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <p className="text-sm">No se encontraron DDS.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="table-header">Número DDS</th>
                  <th className="table-header">Productor</th>
                  <th className="table-header">Commodity</th>
                  <th className="table-header">Partida HS</th>
                  <th className="table-header">Score EUDR</th>
                  <th className="table-header">Riesgo</th>
                  <th className="table-header">Estado</th>
                  <th className="table-header">Generado</th>
                  <th className="table-header">Expira</th>
                </tr>
              </thead>
              <tbody>
                {ddsList.map((dds) => (
                  <tr
                    key={dds.id}
                    onClick={() => router.push(`/dds/${dds.id}`)}
                    className="hover:bg-slate-50 cursor-pointer border-b border-slate-100"
                  >
                    <td className="table-cell font-mono text-xs text-slate-700">{dds.ddsNumber}</td>
                    <td className="table-cell">
                      <span className="font-medium text-slate-900">
                        {(dds.producer as { fullName?: string })?.fullName ?? '—'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                        dds.commodity === 'CAFE' ? 'bg-amber-100 text-amber-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {dds.commodity === 'CAFE' ? '☕ Café' : '🍫 Cacao'}
                      </span>
                    </td>
                    <td className="table-cell font-mono text-xs">{dds.hsCode}</td>
                    <td className="table-cell">
                      <span className={`font-bold ${
                        (dds.eudrScoreAtGeneration ?? 0) >= 80 ? 'text-emerald-600' :
                        (dds.eudrScoreAtGeneration ?? 0) >= 50 ? 'text-amber-600' :
                        'text-red-600'
                      }`}>
                        {dds.eudrScoreAtGeneration ?? '—'}
                      </span>
                    </td>
                    <td className="table-cell">
                      {dds.riskLevelAtGeneration ? (
                        <StatusBadge status={dds.riskLevelAtGeneration} type="risk" />
                      ) : '—'}
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={dds.status} type="dds" />
                    </td>
                    <td className="table-cell text-slate-400 text-xs">
                      {dds.generatedAt ? new Date(dds.generatedAt).toLocaleDateString('es-HN') : '—'}
                    </td>
                    <td className="table-cell text-slate-400 text-xs">
                      {dds.expiresAt ? new Date(dds.expiresAt).toLocaleDateString('es-HN') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200">
            <p className="text-sm text-slate-500">Página {page} de {totalPages}</p>
            <div className="flex gap-2">
              <button
                className="btn-secondary text-sm py-1.5 px-3"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              <button
                className="btn-secondary text-sm py-1.5 px-3"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
