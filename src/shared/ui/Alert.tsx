import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx, toneClasses } from './styles'

type AlertTone = 'danger' | 'warning' | 'success' | 'brand'

const ICONS: Record<AlertTone, LucideIcon> = {
  danger: CircleAlert,
  warning: TriangleAlert,
  success: CircleCheck,
  brand: Info,
}

interface AlertProps {
  tone?: AlertTone
  title?: string
  children?: ReactNode
}

/** Mensaje destacado con ícono. Los errores se anuncian como alerta. */
export function Alert({ tone = 'danger', title, children }: AlertProps) {
  const Icon = ICONS[tone]
  return (
    <div
      className={cx('flex gap-3 rounded-xl px-4 py-3 text-sm leading-relaxed', toneClasses[tone])}
      role={tone === 'danger' ? 'alert' : 'status'}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        {title && <strong className="block font-semibold">{title}</strong>}
        {children}
      </div>
    </div>
  )
}
