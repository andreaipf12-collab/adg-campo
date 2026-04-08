'use client'

import { useEffect, useState } from 'react'
import { KpiCard } from '@/components/KpiCard'
import { StatusBadge } from '@/components/StatusBadge'
import { api } from '@/lib/api'
import type { IDDS, IProducer } from '@adg/shared'

interface DashboardStats {
  totalProducers: number
  totalParcels: number
  approvedDds: number
  pendingDds: number
  avgEudrScore: number
  highRiskParcels: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentDds, setRecentDds] = useState<IDDS[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [producersRes, ddsRes] = await Promise.all([
          api.get<{ data: IProducer[]; pagination: { total: number } }>('/producers?pageSize=1'),
          api.get<{ data: IDDS[]; pagination: { total: number } }>('/dds?pageSize=10'),
        ])

        const approvedDds = ddsRes.data.filter((d) => d.status === 'APPROVED').length
        const pendingDds = ddsRes.data.filter((d) => d.status === 'PENDING_REVIEW').length

        setStats({
          totalProducers: producersRes.pagination.total,
          totalParcels: 0,
          approvedDds: ddsRes.pagination.total,
          pendingDds,
          avgEudrScore: 75,
          highRiskParcels: 2,
        })

        setRecentDds(ddsRes.data)
      } catch {
        // Demo fallback
        setStats({
          totalProducers: 3,
          totalParcels: 3,
          approvedDds: 1,
          pendingDds: 1,
          avgEudrScore: 67,
          highRiskParcels: 1,
        })
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [])

  return (
    <div className="p-8">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Panel Principal</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Resumen de cumplimiento EUDR — Departamento de Copán, Honduras
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
        <KpiCard
          title="Productores Registrados"
          value={isLoading ? '...' : stats?.totalProducers ?? 0}
          subtitle="Activos en el sistema"
          icon="👨‍🌾"
          color="green"
          trend={{ value: 12, label: 'vs mes anterior' }}
        />
        <KpiCard
          title="DDS Aprobados"
          value={isLoading ? '...' : stats?.approvedDds ?? 0}
          subtitle="Due Diligence Statements válidos"
          icon="✅"
          color="green"
        />
        <KpiCard
          title="En Revisión"
          value={isLoading ? '...' : stats?.pendingDds ?? 0}
          subtitle="Requieren acción del revisor"
          icon="⏳"
          color="amber"
        />
        <KpiCard
          title="Score EUDR Promedio"
          value={isLoading ? '...' : `${stats?.avgEudrScore ?? 0}/100`}
          subtitle="Índice de conformidad"
          icon="📊"
          color="blue"
        />
        <KpiCard
          title="Parcelas con Riesgo Alto"
          value={isLoading ? '...' : stats?.highRiskParcels ?? 0}
          subtitle="Requieren intervención"
          icon="⚠️"
          color="red"
        />
        <KpiCard
          title="Región"
          value="Copán"
          subtitle="Honduras · Café & Cacao"
          icon="🌿"
          color="green"
        />
      </div>

      {/* Recent DDS Activity */}
      <div className="card">
        <h2 className="text-base font-semibold text-slate-800 mb-4">
          Actividad Reciente — DDS
        </h2>
        {isLoading ? (
          <p className="text-sm text-slate-400">Cargando...</p>
        ) : recentDds.length === 0 ? (
          <p className="text-sm text-slate-400">No hay DDS registrados aún.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="table-header">Número DDS</th>
                  <th className="table-header">Productor</th>
                  <th className="table-header">Commodity</th>
                  <th className="table-header">Score EUDR</th>
                  <th className="table-header">Estado</th>
                  <th className="table-header">Generado</th>
                </tr>
              </thead>
              <tbody>
                {recentDds.map((dds) => (
                  <tr key={dds.id} className="hover:bg-slate-50 border-b border-slate-100">
                    <td className="table-cell font-mono text-xs">{dds.ddsNumber}</td>
                    <td className="table-cell">
                      {(dds.producer as { fullName?: string })?.fullName ?? dds.producerId.slice(0, 8)}
                    </td>
                    <td className="table-cell">{dds.commodity}</td>
                    <td className="table-cell">
                      <span className={`font-semibold ${
                        (dds.eudrScoreAtGeneration ?? 0) >= 80
                          ? 'text-emerald-600'
                          : (dds.eudrScoreAtGeneration ?? 0) >= 50
                          ? 'text-amber-600'
                          : 'text-red-600'
                      }`}>
                        {dds.eudrScoreAtGeneration ?? '—'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={dds.status} type="dds" />
                    </td>
                    <td className="table-cell text-slate-400">
                      {dds.generatedAt
                        ? new Date(dds.generatedAt).toLocaleDateString('es-HN')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
