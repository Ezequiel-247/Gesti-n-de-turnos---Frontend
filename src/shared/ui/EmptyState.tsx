import type { ReactNode } from 'react'

interface EmptyStateProps {
  title?: string
  children: ReactNode
  action?: ReactNode
  /** Indica una carga en curso: se anuncia como estado. */
  busy?: boolean
}

/** Espacio vacío o de carga dentro de una sección. */
export function EmptyState({ title, children, action, busy = false }: EmptyStateProps) {
  return (
    <div
      className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center"
      role={busy ? 'status' : undefined}
    >
      {title && <h3 className="m-0 text-base font-semibold text-ink">{title}</h3>}
      <p className="m-0 max-w-md text-sm leading-relaxed text-ink-soft">{children}</p>
      {action}
    </div>
  )
}
