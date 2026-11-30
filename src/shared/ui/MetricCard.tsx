import type { LucideIcon } from 'lucide-react'
import { cx } from './styles'

/** Degradé del ícono y de la línea inferior, y el tono suave del círculo decorativo. */
const TONES = {
  brand: { gradient: 'from-brand to-[#6d5cf0]', soft: 'bg-brand-soft' },
  accent: { gradient: 'from-accent to-[#2bb39b]', soft: 'bg-accent-soft' },
  warning: { gradient: 'from-[#c2410c] to-[#f59e0b]', soft: 'bg-warning-soft' },
  danger: { gradient: 'from-danger to-[#f87171]', soft: 'bg-danger-soft' },
  neutral: { gradient: 'from-[#8f8da5] to-[#c9c7d8]', soft: 'bg-canvas' },
}

export type MetricTone = keyof typeof TONES

interface MetricCardProps {
  icon: LucideIcon
  label: string
  value: string | number
  tone: MetricTone
  hint?: string
}

/** Indicador numérico con ícono: el valor nunca se corta en dos líneas. */
export function MetricCard({ icon: Icon, label, value, tone, hint }: MetricCardProps) {
  const colors = TONES[tone]
  return (
    <article className="relative flex items-center gap-4 overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-raised">
      <span
        aria-hidden="true"
        className={cx('absolute -top-8 -right-8 size-28 rounded-full opacity-70', colors.soft)}
      />
      <span
        aria-hidden="true"
        className={cx(
          'relative grid size-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-white shadow-raised',
          colors.gradient,
        )}
      >
        <Icon className="size-6" />
      </span>
      <div className="relative flex min-w-0 flex-col">
        <span className="text-sm font-semibold text-ink-soft">{label}</span>
        <strong className="text-3xl leading-tight whitespace-nowrap tabular-nums">{value}</strong>
        {hint && <span className="truncate text-xs text-ink-soft">{hint}</span>}
      </div>
      <span aria-hidden="true" className={cx('absolute inset-x-0 bottom-0 h-1 bg-linear-to-r', colors.gradient)} />
    </article>
  )
}
