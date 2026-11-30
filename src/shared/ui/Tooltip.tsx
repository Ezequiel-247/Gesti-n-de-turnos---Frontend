import type { ReactNode } from 'react'
import { cx } from './styles'

type TooltipSide = 'top' | 'bottom'

const SIDES: Record<TooltipSide, string> = {
  top: 'bottom-full mb-2',
  bottom: 'top-full mt-2',
}

interface TooltipProps {
  /** Texto corto que se ve al apoyar el cursor o al llegar con el teclado. */
  label: string
  side?: TooltipSide
  className?: string
  children: ReactNode
}

/**
 * Etiqueta flotante para botones de solo ícono. Es visual: el botón tiene que
 * seguir teniendo su `aria-label`, así que la etiqueta queda oculta a los lectores.
 */
export function Tooltip({ label, side = 'bottom', className, children }: TooltipProps) {
  return (
    <span className={cx('group/tip relative inline-flex', className)}>
      {children}
      <span
        aria-hidden="true"
        className={cx(
          'pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white opacity-0 shadow-card transition-opacity',
          'group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-focus-visible/tip:opacity-100',
          SIDES[side],
        )}
      >
        {label}
      </span>
    </span>
  )
}
