'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { StatusBadge } from '@/components/StatusBadge'
import { api } from '@/lib/api'
import type { IParcel, IPhoto } from '@adg/shared'

interface ParcelDetail extends IParcel {
  producer: { fullName: string; department: string; municipality: string }
  photos: IPhoto[]
}

function ScoreBar({ label, score, max }: { label: string; score: number; max: number }) {
  const pct = Math.round((score / max) * 100)
  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="w-36 text-sm text-slate-600 shrink-0">{label}</span>
      <div className="flex-1 bg-slate-100 rounded-full h-2.5">
        <div
          className={`h-2.5 rounded-full ${score === max ? 'bg-emerald-500' : score > 0 ? 'bg-amber-400' : 'bg-slate-300'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-12 text-right text-sm font-semibold text-slate-700">
        {score}/{max}
      </span>
    </div>
  )
}

export default function ParcelDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [parcel, setParcel] = useState<ParcelDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get<{ data: ParcelDetail }>(`/parcels/${id}`)
        setParcel(res.data)
      } catch {
        setError('No se pudo cargar la parcela.')
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [id])

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !parcel) {
    return (
      <div className="p-8">
        <div className="card text-center text-red-600">{error || 'Parcela no encontrada.'}</div>
      </div>
    )
  }

  const totalScore = parcel.scoreTotalEudr ?? 0

  return (
    <div className="p-8 max-w-5xl">
      <button
        onClick={() => router.back()}
        className="text-sm text-primary-700 hover:underline mb-4 flex items-center gap-1"
      >
        ← Volver
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Parcela — {parcel.municipality ?? parcel.producer.municipality}, {parcel.department ?? parcel.producer.department}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Productor: <span className="font-medium text-slate-700">{parcel.producer.fullName}</span>
          </p>
        </div>
        <div className="text-right">
          <div className={`text-3xl font-bold ${
            totalScore >= 80 ? 'text-emerald-600' :
            totalScore >= 50 ? 'text-amber-600' : 'text-red-600'
          }`}>
            {totalScore}/100
          </div>
          <p className="text-xs text-slate-500">Score EUDR</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Geo Info */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Datos Geoespaciales
          </h2>
          <dl className="space-y-0">
            {[
              ['Tipo de Geometría', parcel.geometryType],
              ['Área (ha)', parcel.areaHa?.toFixed(2)],
              ['Municipio', parcel.municipality],
              ['Dentro de Honduras', parcel.withinHonduras === true ? 'Sí' : parcel.withinHonduras === false ? 'No' : '—'],
              ['Intercepta Área Protegida', parcel.intersectsProtectedArea === true ? 'Sí' : parcel.intersectsProtectedArea === false ? 'No' : '—'],
              ['Área Protegida', parcel.protectedAreaName],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex py-2 border-b border-slate-100 last:border-0">
                <dt className="w-44 shrink-0 text-sm text-slate-500">{label}</dt>
                <dd className="text-sm text-slate-900 font-medium">{value ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Deforestation Check */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Verificación GFW
          </h2>
          <div className="mb-4 flex items-center gap-3">
            <span className={parcel.deforestationChecked ? 'text-emerald-600' : 'text-amber-600'}>
              {parcel.deforestationChecked ? '✓ Verificado' : '⏳ Pendiente'}
            </span>
            {parcel.deforestationRisk && (
              <StatusBadge status={parcel.deforestationRisk} type="risk" />
            )}
          </div>
          <dl className="space-y-0">
            {[
              ['Fecha Verificación', parcel.gfwCheckDate ? new Date(parcel.gfwCheckDate).toLocaleDateString('es-HN') : undefined],
              ['Pérdida Forestal (ha)', parcel.gfwForestLossHa?.toFixed(3)],
              ['NDVI', parcel.ndviValue?.toFixed(3)],
              ['NDVI Consistente', parcel.ndviCropConsistent === true ? 'Sí' : parcel.ndviCropConsistent === false ? 'No' : '—'],
              ['Fecha Imagen NDVI', parcel.ndviImageDate ? new Date(parcel.ndviImageDate).toLocaleDateString('es-HN') : undefined],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex py-2 border-b border-slate-100 last:border-0">
                <dt className="w-44 shrink-0 text-sm text-slate-500">{label}</dt>
                <dd className="text-sm text-slate-900 font-medium">{value ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* EUDR Score Breakdown */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Desglose Score EUDR
          </h2>
          <div className="space-y-1">
            <ScoreBar label="GFW (deforestación)" score={parcel.scoreGfw ?? 0} max={30} />
            <ScoreBar label="Legal (tenencia)" score={parcel.scoreLegal ?? 0} max={25} />
            <ScoreBar label="Evidencia fotográfica" score={parcel.scorePhoto ?? 0} max={20} />
            <ScoreBar label="NDVI (cultivo)" score={parcel.scoreNdvi ?? 0} max={15} />
            <ScoreBar label="Sin fraude" score={parcel.scoreNoFraud ?? 0} max={10} />
            <div className="mt-3 pt-3 border-t border-slate-200 flex items-center gap-3">
              <span className="w-36 text-sm font-semibold text-slate-900 shrink-0">Total</span>
              <div className="flex-1 bg-slate-100 rounded-full h-3">
                <div
                  className={`h-3 rounded-full ${totalScore >= 80 ? 'bg-emerald-500' : totalScore >= 50 ? 'bg-amber-400' : 'bg-red-500'}`}
                  style={{ width: `${totalScore}%` }}
                />
              </div>
              <span className="w-12 text-right text-sm font-bold text-slate-900">{totalScore}/100</span>
            </div>
          </div>
        </div>

        {/* Carbon / Agroforestry */}
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Agroforestería & Carbono
          </h2>
          <dl>
            {[
              ['Sistema Agroforestal', parcel.agroforestrySystem === true ? 'Sí' : parcel.agroforestrySystem === false ? 'No' : '—'],
              ['Cobertura de Sombra (%)', parcel.shadeCoverPct?.toFixed(1)],
              ['Biomasa Estimada (tCO₂)', parcel.biomassEstTCo2?.toFixed(1)],
              ['Fecha Verificación C', parcel.carbonCheckDate ? new Date(parcel.carbonCheckDate).toLocaleDateString('es-HN') : undefined],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex py-2 border-b border-slate-100 last:border-0">
                <dt className="w-44 shrink-0 text-sm text-slate-500">{label}</dt>
                <dd className="text-sm text-slate-900 font-medium">{value ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Photos */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4">
            Evidencia Fotográfica ({parcel.photos?.length ?? 0} fotos)
          </h2>
          {parcel.photos?.length === 0 ? (
            <p className="text-sm text-slate-400">Sin fotos registradas para esta parcela.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {parcel.photos.map((photo) => (
                <div key={photo.id} className="aspect-square bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center text-slate-400 text-sm">
                  <div className="text-center">
                    <div className="text-2xl mb-1">📷</div>
                    <div className="text-xs px-2 truncate">{photo.filename}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
