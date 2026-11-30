import type { LucideIcon } from 'lucide-react'

interface SectionTitleProps {
  icon: LucideIcon
  number?: number
  title: string
  subtitle?: string
}

/** Título numerado de una sección de la reserva, con ícono. */
export function SectionTitle({ icon: Icon, number, title, subtitle }: SectionTitleProps) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 className="m-0 text-lg font-bold">{number === undefined ? title : `${number}. ${title}`}</h2>
        {subtitle && <p className="m-0 text-sm text-ink-soft first-letter:uppercase">{subtitle}</p>}
      </div>
    </div>
  )
}
