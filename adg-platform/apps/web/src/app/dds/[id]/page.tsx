'use client'

import { useEffect, useState, FormEvent } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { StatusBadge } from '@/components/StatusBadge'
import { api } from '@/lib/api'
import type { IDDS, IProducer, IParcel } from '@adg/shared'

interface DdsDetail extends IDDS {
  producer: IProducer
  parcel: IParcel & { photos: { id: string; filename: string }[] }
}

function InfoRow({ label, value }: { label: string; value: string | number | undefined | null }) {
  return (
    <div className="flex py-2.5 border-b border-slate-100 last:border-0">
      <dt className="w-48 shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 font-medium">{value ?? '—'}</dd>
    </div>
  )
}

export default function DdsDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [dds, setDds] = useState<DdsDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  async function load() {
    try {
      const res = await api.get<{ data: DdsDetail }>(`/dds/${id}`)
      setDds(res.data)
    } catch {
      setError('No se pudo cargar el DDS.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { load() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleApprove() {
    setActionLoading(true)
    try {
      await api.post(`/dds/${id}/approve`, {})
      setSuccessMsg('DDS aprobado exitosamente.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al aprobar.')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleReject(e: FormEvent) {
    e.preventDefault()
    if (!rejectReason.trim()) return
    setActionLoading(true)
    try {
      await api.post(`/dds/${id}/reject`, { reason: rejectReason })
      setShowRejectModal(false)
      setSuccessMsg('DDS rechazado.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al rechazar.')
    } finally {
      setActionLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error && !dds) {
    return <div className="p-8"><div className="card text-center text-red-600">{error}</div></div>
  }

  if (!dds) return null

  return (
    <div className="p-8 max-w-4xl">
      <button onClick={() => router.back()} className="text-sm text-primary-700 hover:underline mb-4 flex items-center gap-1">
        ← Volver a DDS
      </button>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg mb-5 text-sm">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-5 text-sm">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl font-bold text-slate-900 font-mono">{dds.ddsNumber}</h1>
            <StatusBadge status={dds.status} type="dds" />
          </div>
          <p className="text-slate-500 text-sm">
            {dds.producer.fullName} · {dds.commodity === 'CAFE' ? 'Café' : 'Cacao'} · HS {dds.hsCode}
          </p>
        </div>

        {/* Actions */}
        {dds.status === 'PENDING_REVIEW' && (
          <div className="flex gap-3">
            <button
              onClick={handleApprove}
              disabled={actionLoading}
              className="btn-primary text-sm disabled:opacity-60"
            >
              ✓ Aprobar
            </button>
            <button
              onClick={() => setShowRejectModal(true)}
              disabled={actionLoading}
              className="btn-danger text-sm disabled:opacity-60"
            >
              ✕ Rechazar
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* DDS Info */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">Datos DDS</h2>
          <dl>
            <InfoRow label="Número DDS" value={dds.ddsNumber} />
            <InfoRow label="Commodity" value={dds.commodity === 'CAFE' ? 'Café (0901.10)' : 'Cacao (1801.00)'} />
            <InfoRow label="Partida Arancelaria" value={dds.hsCode} />
            <InfoRow label="País de Producción" value="Honduras (HN)" />
            <InfoRow label="Clasificación Riesgo País" value={dds.countryRiskClass} />
            <InfoRow label="Score EUDR" value={dds.eudrScoreAtGeneration} />
            <InfoRow label="Nivel de Riesgo" value={dds.riskLevelAtGeneration} />
            <InfoRow label="Generado" value={dds.generatedAt ? new Date(dds.generatedAt).toLocaleString('es-HN') : undefined} />
            <InfoRow label="Aprobado" value={dds.approvedAt ? new Date(dds.approvedAt).toLocaleString('es-HN') : undefined} />
            <InfoRow label="Rechazado" value={dds.rejectedAt ? new Date(dds.rejectedAt).toLocaleString('es-HN') : undefined} />
            <InfoRow label="Razón Rechazo" value={dds.rejectedReason} />
            <InfoRow label="Expira" value={dds.expiresAt ? new Date(dds.expiresAt).toLocaleDateString('es-HN') : undefined} />
            <InfoRow label="Ref. TRACES NT" value={dds.tracesNtRef} />
          </dl>
        </div>

        {/* Producer summary */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">Productor</h2>
          <dl>
            <InfoRow label="Nombre" value={dds.producer.fullName} />
            <InfoRow label="ID IHCAFE" value={dds.producer.ihcafeId} />
            <InfoRow label="DPI" value={dds.producer.nationalId} />
            <InfoRow label="Departamento" value={dds.producer.department} />
            <InfoRow label="Municipio" value={dds.producer.municipality} />
            <InfoRow label="Tenencia Tierra" value={dds.producer.landTenureStatus} />
            <InfoRow label="Libre Trabajo Infantil" value={dds.producer.childLaborFree === true ? 'Sí' : dds.producer.childLaborFree === false ? 'No' : undefined} />
          </dl>
        </div>

        {/* Parcel summary */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Parcela Vinculada
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-slate-900">{dds.parcel.scoreTotalEudr ?? '—'}</p>
              <p className="text-xs text-slate-500 mt-1">Score EUDR</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-slate-900">{dds.parcel.areaHa?.toFixed(1) ?? '—'}</p>
              <p className="text-xs text-slate-500 mt-1">Hectáreas</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-slate-900">{dds.parcel.photos?.length ?? 0}</p>
              <p className="text-xs text-slate-500 mt-1">Fotos</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-slate-900">{dds.parcel.deforestationChecked ? '✓' : '⏳'}</p>
              <p className="text-xs text-slate-500 mt-1">Geo-Check</p>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">Rechazar DDS</h3>
              <p className="text-sm text-slate-500 mt-1">
                Proporcione una razón para el rechazo del DDS {dds.ddsNumber}.
              </p>
            </div>
            <form onSubmit={handleReject} className="px-6 py-5 space-y-4">
              <div>
                <label className="label">Razón del Rechazo *</label>
                <textarea
                  className="input h-28 resize-none"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Describa el motivo del rechazo..."
                  required
                  minLength={5}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || rejectReason.trim().length < 5}
                  className="btn-danger disabled:opacity-60"
                >
                  {actionLoading ? 'Procesando...' : 'Confirmar Rechazo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
