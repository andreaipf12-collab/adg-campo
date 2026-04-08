'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { DataTable, Column } from '@/components/DataTable'
import { api } from '@/lib/api'
import type { IProducer } from '@adg/shared'

const LAND_TENURE_LABELS: Record<string, string> = {
  FORMAL_TITLE:       'Título Formal',
  INFORMAL_POSSESSION: 'Posesión Informal',
  COOPERATIVE:        'Cooperativa',
  RENTED:             'Arrendado',
  UNKNOWN:            'Desconocido',
}

export default function ProducersPage() {
  const router = useRouter()
  const [producers, setProducers] = useState<IProducer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  const loadProducers = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        ...(search ? { search } : {}),
      })
      const res = await api.get<{ data: IProducer[]; pagination: { total: number } }>(
        `/producers?${params}`
      )
      setProducers(res.data)
      setTotal(res.pagination.total)
    } catch {
      setProducers([])
    } finally {
      setIsLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    loadProducers()
  }, [loadProducers])

  const columns: Column<IProducer>[] = [
    {
      key: 'fullName',
      header: 'Nombre Completo',
      render: (row) => (
        <span className="font-medium text-slate-900">{row.fullName}</span>
      ),
    },
    {
      key: 'ihcafeId',
      header: 'ID IHCAFE',
      render: (row) => (
        <span className="font-mono text-xs">{row.ihcafeId ?? '—'}</span>
      ),
    },
    {
      key: 'municipality',
      header: 'Municipio',
      render: (row) => `${row.municipality}, ${row.department}`,
    },
    {
      key: 'landTenureStatus',
      header: 'Tenencia',
      render: (row) => (
        <span className="text-xs">{LAND_TENURE_LABELS[row.landTenureStatus] ?? row.landTenureStatus}</span>
      ),
    },
    {
      key: 'fpicRequired',
      header: 'FPIC',
      render: (row) => (
        <span className={`text-xs font-medium ${row.fpicRequired ? 'text-amber-600' : 'text-slate-400'}`}>
          {row.fpicRequired ? (row.fpicCompleted ? '✓ Completado' : '⚠ Pendiente') : 'N/A'}
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Estado',
      render: (row) => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
          row.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
        }`}>
          {row.active ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Registrado',
      render: (row) => (
        <span className="text-slate-400 text-xs">
          {new Date(row.createdAt).toLocaleDateString('es-HN')}
        </span>
      ),
    },
  ]

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Productores</h1>
          <p className="text-slate-500 mt-1 text-sm">{total} productores registrados en el sistema</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => router.push('/producers/new')}
        >
          + Nuevo Productor
        </button>
      </div>

      {/* Search */}
      <div className="card mb-6">
        <div className="flex gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Buscar por nombre, ID IHCAFE, DPI..."
              className="input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <DataTable
          columns={columns}
          data={producers}
          isLoading={isLoading}
          emptyMessage="No se encontraron productores."
          onRowClick={(row) => router.push(`/producers/${row.id}`)}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200">
            <p className="text-sm text-slate-500">
              Página {page} de {totalPages}
            </p>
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
