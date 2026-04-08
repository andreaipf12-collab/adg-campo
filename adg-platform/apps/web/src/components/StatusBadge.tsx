import type { DDSStatus, RiskLevel } from '@adg/shared'

interface StatusBadgeProps {
  status: DDSStatus | RiskLevel | string
  type?: 'dds' | 'risk' | 'generic'
}

const ddsStyles: Record<string, string> = {
  DRAFT:          'bg-slate-100 text-slate-700 border-slate-200',
  PENDING_REVIEW: 'bg-amber-100 text-amber-700 border-amber-200',
  APPROVED:       'bg-emerald-100 text-emerald-700 border-emerald-200',
  REJECTED:       'bg-red-100 text-red-700 border-red-200',
  EXPIRED:        'bg-gray-100 text-gray-500 border-gray-200',
}

const ddsLabels: Record<string, string> = {
  DRAFT:          'Borrador',
  PENDING_REVIEW: 'En Revisión',
  APPROVED:       'Aprobado',
  REJECTED:       'Rechazado',
  EXPIRED:        'Expirado',
}

const riskStyles: Record<string, string> = {
  NONE:   'bg-emerald-100 text-emerald-700 border-emerald-200',
  LOW:    'bg-yellow-100 text-yellow-700 border-yellow-200',
  MEDIUM: 'bg-orange-100 text-orange-700 border-orange-200',
  HIGH:   'bg-red-100 text-red-700 border-red-200',
}

const riskLabels: Record<string, string> = {
  NONE:   'Sin Riesgo',
  LOW:    'Bajo',
  MEDIUM: 'Medio',
  HIGH:   'Alto',
}

export function StatusBadge({ status, type = 'dds' }: StatusBadgeProps) {
  const styles = type === 'risk' ? riskStyles : ddsStyles
  const labels = type === 'risk' ? riskLabels : ddsLabels

  const style = styles[status] ?? 'bg-slate-100 text-slate-700 border-slate-200'
  const label = labels[status] ?? status

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      {label}
    </span>
  )
}
