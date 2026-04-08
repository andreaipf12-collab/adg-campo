'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { StatusBadge } from '@/components/StatusBadge'
import { api } from '@/lib/api'
import type { IProducer, IParcel, IDDS } from '@adg/shared'

interface ProducerDetail extends IProducer {
  parcels: IParcel[]
  dds: IDDS[]
}

const LAND_TENURE_LABELS: Record<string, string> = {
  FORMAL_TITLE:       'Título Formal',
  INFORMAL_POSSESSION: 'Posesión Informal',
  COOPERATIVE:        'Cooperativa',
  RENTED:             'Arrendado',
  UNKNOWN:            'Desconocido',
}

function InfoRow({ label, value }: { label: string; value: string | number | boolean | undefined | null }) {
  const displayValue =
    value === true ? 'Sí' :
    value === false ? 'No' :
    value === null || value === undefined ? '—' :
    String(value)

  return (
    <div className="flex py-2.5 border-b border-slate-100 last:border-0">
      <dt className="w-44 shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 font-medium">{displayValue}</dd>
    </div>
  )
}

export default function ProducerDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [producer, setProducer] = useState<ProducerDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get<{ data: ProducerDetail }>(`/producers/${id}`)
        setProducer(res.data)
      } catch {
        setError('No se pudo cargar el productor.')
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [id])

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center h-64 text-slate-400">
        <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !producer) {
    return (
      <div className="p-8">
        <div className="card text-center text-red-600">{error || 'Productor no encontrado.'}</div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-5xl">
      {/* Breadcrumb */}
      <button
        onClick={() => router.back()}
        className="text-sm text-primary-700 hover:underline mb-4 flex items-center gap-1"
      >
        ← Volver a Productores
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{producer.fullName}</h1>
          <p className="text-slate-500 text-sm mt-1">
            {producer.municipality}, {producer.department}
            {producer.community ? ` · ${producer.community}` : ''}
          </p>
        </div>
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
          producer.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
        }`}>
          {producer.active ? 'Activo' : 'Inactivo'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Info */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Información General
          </h2>
          <dl>
            <InfoRow label="ID IHCAFE" value={producer.ihcafeId} />
            <InfoRow label="DPI / Identidad" value={producer.nationalId} />
            <InfoRow label="Teléfono" value={producer.phone} />
            <InfoRow label="Departamento" value={producer.department} />
            <InfoRow label="Municipio" value={producer.municipality} />
            <InfoRow label="Comunidad" value={producer.community} />
          </dl>
        </div>

        {/* Compliance */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Cumplimiento Social
          </h2>
          <dl>
            <InfoRow label="Tenencia de Tierra" value={LAND_TENURE_LABELS[producer.landTenureStatus]} />
            <InfoRow label="N° Título Tierra" value={producer.landTitleNumber} />
            <InfoRow label="Libre de Trabajo Infantil" value={producer.childLaborFree} />
            <InfoRow label="Contrato Formal" value={producer.formalContract} />
            <InfoRow label="Salario Conforme" value={producer.wageCompliant} />
            <InfoRow label="FPIC Requerido" value={producer.fpicRequired} />
            <InfoRow label="FPIC Completado" value={producer.fpicCompleted} />
          </dl>
        </div>

        {/* Parcels */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Parcelas ({producer.parcels?.length ?? 0})
          </h2>
          {producer.parcels?.length === 0 ? (
            <p className="text-sm text-slate-400">Sin parcelas registradas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="table-header">ID</th>
                    <th className="table-header">Tipo</th>
                    <th className="table-header">Área (ha)</th>
                    <th className="table-header">Score EUDR</th>
                    <th className="table-header">Riesgo</th>
                    <th className="table-header">Geo-Check</th>
                  </tr>
                </thead>
                <tbody>
                  {producer.parcels.map((parcel) => (
                    <tr
                      key={parcel.id}
                      className="hover:bg-slate-50 cursor-pointer border-b border-slate-100"
                      onClick={() => router.push(`/parcels/${parcel.id}`)}
                    >
                      <td className="table-cell font-mono text-xs">{parcel.id.slice(0, 8)}…</td>
                      <td className="table-cell">{parcel.geometryType}</td>
                      <td className="table-cell">{parcel.areaHa?.toFixed(2) ?? '—'}</td>
                      <td className="table-cell">
                        <span className={`font-semibold ${
                          (parcel.scoreTotalEudr ?? 0) >= 80 ? 'text-emerald-600' :
                          (parcel.scoreTotalEudr ?? 0) >= 50 ? 'text-amber-600' :
                          'text-red-600'
                        }`}>
                          {parcel.scoreTotalEudr ?? '—'}
                        </span>
                      </td>
                      <td className="table-cell">
                        {parcel.deforestationRisk ? (
                          <StatusBadge status={parcel.deforestationRisk} type="risk" />
                        ) : '—'}
                      </td>
                      <td className="table-cell">
                        <span className={parcel.deforestationChecked ? 'text-emerald-600' : 'text-amber-600'}>
                          {parcel.deforestationChecked ? '✓ Verificado' : '⏳ Pendiente'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* DDS */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Due Diligence Statements ({producer.dds?.length ?? 0})
          </h2>
          {producer.dds?.length === 0 ? (
            <p className="text-sm text-slate-400">Sin DDS generados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="table-header">Número</th>
                    <th className="table-header">Commodity</th>
                    <th className="table-header">Score</th>
                    <th className="table-header">Estado</th>
                    <th className="table-header">Generado</th>
                    <th className="table-header">Expira</th>
                  </tr>
                </thead>
                <tbody>
                  {producer.dds.map((dds) => (
                    <tr
                      key={dds.id}
                      className="hover:bg-slate-50 cursor-pointer border-b border-slate-100"
                      onClick={() => router.push(`/dds/${dds.id}`)}
                    >
                      <td className="table-cell font-mono text-xs">{dds.ddsNumber}</td>
                      <td className="table-cell">{dds.commodity}</td>
                      <td className="table-cell font-semibold">{dds.eudrScoreAtGeneration ?? '—'}</td>
                      <td className="table-cell">
                        <StatusBadge status={dds.status} type="dds" />
                      </td>
                      <td className="table-cell text-slate-400">
                        {dds.generatedAt ? new Date(dds.generatedAt).toLocaleDateString('es-HN') : '—'}
                      </td>
                      <td className="table-cell text-slate-400">
                        {dds.expiresAt ? new Date(dds.expiresAt).toLocaleDateString('es-HN') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
