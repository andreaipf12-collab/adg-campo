interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: {
    value: number
    label: string
  }
  icon?: string
  color?: 'green' | 'blue' | 'amber' | 'red' | 'slate'
}

const colorMap = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  blue:  'bg-blue-50 text-blue-700 border-blue-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  red:   'bg-red-50 text-red-700 border-red-200',
  slate: 'bg-slate-50 text-slate-700 border-slate-200',
}

const iconBgMap = {
  green: 'bg-emerald-100 text-emerald-600',
  blue:  'bg-blue-100 text-blue-600',
  amber: 'bg-amber-100 text-amber-600',
  red:   'bg-red-100 text-red-600',
  slate: 'bg-slate-100 text-slate-600',
}

export function KpiCard({ title, value, subtitle, trend, icon, color = 'slate' }: KpiCardProps) {
  return (
    <div className={`rounded-xl border p-5 ${colorMap[color]} bg-white`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
          {trend && (
            <p className={`mt-2 text-xs font-medium ${trend.value >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {trend.value >= 0 ? '▲' : '▼'} {Math.abs(trend.value)}% {trend.label}
            </p>
          )}
        </div>
        {icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl ${iconBgMap[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  )
}
