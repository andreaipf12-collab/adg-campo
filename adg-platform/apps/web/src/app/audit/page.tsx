'use client'

import { useEffect, useState, useCallback } from 'react'
import { api } from '@/lib/api'
import type { IAuditLog } from '@adg/shared'

const ACTION_LABELS: Record<string, string> = {
  CREATE:       'Creación',
  UPDATE:       'Actualización',
  DELETE:       'Eliminación',
  LOGIN:        'Inicio Sesión',
  GENERATE_DDS: 'Generar DDS',
  APPROVE_DDS:  'Aprobar DDS',
  GEO_CHECK:    'Verificación Geo',
}

const ACTION_COLORS: Record<string, string> = {
  CREATE:       'bg-emerald-100 text-emerald-700',
  UPDATE:       'bg-blue-100 text-blue-700',
  DELETE:       'bg-red-100 text-red-700',
  LOGIN:        'bg-slate-100 text-slate-600',
  GENERATE_DDS: 'bg-purple-100 text-purple-700',
  APPROVE_DDS:  'bg-emerald-100 text-emerald-700',
  GEO_CHECK:    'bg-cyan-100 text-cyan-700',
}

export default function AuditPage() {
  const [logs, setLogs] = useState<IAuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')
  const [entityFilter, setEntityFilter] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [selected, setSelected] = useState<IAuditLog | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '50',
        ...(actionFilter ? { action: actionFilter } : {}),
        ...(entityFilter ? { entityType: entityFilter } : {}),
      })
      const res = await api.get<{ data: IAuditLog[]; pagination: { total: number } }>(`/audit?${params}`)
      setLogs(res.data)
      setTotal(res.pagination.total)
    } catch {
      setLogs([])
    } finally {
      setIsLoading(false)
    }
  }, [page, actionFilter, entityFilter])

  useEffect(() => { load() }, [load])

  const totalPages = Math.ceil(total / 50)

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Trazabilidad y Auditoría</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Registro inmutable de todas las operaciones — {total} eventos registrados
        </p>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="label text-xs">Acción</label>
            <select
              className="input w-44"
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1) }}
            >
              <option value="">Todas</option>
              {Object.entries(ACTION_LABELS).map(([val, lbl]) => (
                <option key={val} value={val}>{lbl}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs">Entidad</label>
            <select
              className="input w-40"
              value={entityFilter}
              onChange={(e) => { setEntityFilter(e.target.value); setPage(1) }}
            >
              <option value="">Todas</option>
              {['Producer', 'Parcel', 'DDS', 'Photo', 'User'].map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <p className="text-sm">No se encontraron registros.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="table-header">Fecha / Hora</th>
                  <th className="table-header">Usuario</th>
                  <th className="table-header">Acción</th>
                  <th className="table-header">Entidad</th>
                  <th className="table-header">ID Entidad</th>
                  <th className="table-header">IP</th>
                  <th className="table-header">Hash SHA-256</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50 cursor-pointer border-b border-slate-100"
                    onClick={() => setSelected(log)}
                  >
                    <td className="table-cell text-slate-500 text-xs whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('es-HN')}
                    </td>
                    <td className="table-cell">
                      <div className="text-xs">
                        <p className="font-medium text-slate-800">{log.userEmail ?? 'Sistema'}</p>
                        <p className="text-slate-400">{log.userRole}</p>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${ACTION_COLORS[log.action] ?? 'bg-slate-100 text-slate-600'}`}>
                        {ACTION_LABELS[log.action] ?? log.action}
                      </span>
                    </td>
                    <td className="table-cell text-slate-600">{log.entityType}</td>
                    <td className="table-cell font-mono text-xs text-slate-500">{log.entityId.slice(0, 8)}…</td>
                    <td className="table-cell text-xs text-slate-400">{log.ipAddress ?? '—'}</td>
                    <td className="table-cell font-mono text-xs text-slate-300">{log.dataHash.slice(0, 12)}…</td>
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
              <button className="btn-secondary text-sm py-1.5 px-3" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Anterior</button>
              <button className="btn-secondary text-sm py-1.5 px-3" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Siguiente</button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold">Detalle de Evento</h3>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
            </div>
            <div className="px-6 py-5 space-y-3">
              {[
                ['ID Evento', selected.id],
                ['Fecha', new Date(selected.createdAt).toLocaleString('es-HN')],
                ['Usuario', selected.userEmail ?? 'Sistema'],
                ['Rol', selected.userRole],
                ['Acción', selected.action],
                ['Entidad', selected.entityType],
                ['ID Entidad', selected.entityId],
                ['IP', selected.ipAddress],
                ['Device ID', selected.deviceId],
                ['User Agent', selected.userAgent],
                ['Hash SHA-256', selected.dataHash],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex gap-3">
                  <dt className="w-36 shrink-0 text-sm text-slate-500">{label}</dt>
                  <dd className="text-sm text-slate-900 font-mono break-all">{value ?? '—'}</dd>
                </div>
              ))}
              {!!selected.newData && (
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-1">Datos nuevos:</p>
                  <pre className="bg-slate-50 rounded p-3 text-xs text-slate-700 overflow-auto max-h-48">
                    {JSON.stringify(selected.newData, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
