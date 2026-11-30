import type { ReactNode } from 'react'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  description?: ReactNode
  actions?: ReactNode
}

/** Encabezado de pantalla: antetítulo, título, descripción y acciones. */
export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-2">
        {eyebrow && <p className="m-0 text-xs font-bold tracking-widest text-brand uppercase">{eyebrow}</p>}
        <h1 className="m-0 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {description && <p className="m-0 max-w-2xl text-base leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
