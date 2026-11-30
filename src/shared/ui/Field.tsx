import type { ReactNode } from 'react'
import { cx } from './styles'

interface FieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: string
  className?: string
  /** Identificador para el recorrido guiado (`data-tour`). */
  tour?: string
  /** El control (input o select) que describe la etiqueta. */
  children: ReactNode
}

/** Etiqueta, control y textos de ayuda o error, en ese orden. */
export function Field({ label, hint, error, className, tour, children }: FieldProps) {
  return (
    <label className={cx('flex flex-col gap-1.5', className)} data-tour={tour}>
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <small className="text-xs leading-relaxed text-ink-soft">{hint}</small>}
      {error && <small className="text-xs font-medium text-danger">{error}</small>}
    </label>
  )
}
