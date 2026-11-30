import type { HTMLAttributes } from 'react'
import { cx } from './styles'

/** Superficie blanca con borde y sombra suaves. */
export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section className={cx('rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6', className)} {...props} />
  )
}
