import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface BandHeaderProps {
  icon: LucideIcon
  title: string
  subtitle?: ReactNode
  /** Contenido a la derecha, por ejemplo una etiqueta. */
  aside?: ReactNode
}

/** Encabezado violeta de las tarjetas del flujo de reserva. */
export function BandHeader({ icon: Icon, title, subtitle, aside }: BandHeaderProps) {
  return (
    <header className="relative overflow-hidden bg-linear-to-br from-brand to-[#6d5dfc] px-6 py-5 text-white">
      <span aria-hidden="true" className="absolute -top-12 -right-10 size-36 rounded-full bg-white/10" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/20">
            <Icon className="size-5" />
          </span>
          <div className="flex flex-col">
            <h2 className="m-0 text-xl font-bold">{title}</h2>
            {subtitle && <span className="text-sm text-white/85 first-letter:uppercase">{subtitle}</span>}
          </div>
        </div>
        {aside}
      </div>
    </header>
  )
}
