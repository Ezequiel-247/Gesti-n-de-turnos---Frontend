import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cx } from './styles'

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'accent' | 'quiet' | 'danger'
export type ButtonSize = 'md' | 'sm'

const base = cx(
  'inline-flex items-center justify-center gap-2 rounded-xl border text-center leading-tight font-semibold no-underline',
  'cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-50',
)
const variants: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-brand text-white shadow-raised hover:bg-brand-strong',
  secondary: 'border-line bg-surface text-ink hover:border-brand/40 hover:text-brand',
  soft: 'border-transparent bg-brand-soft text-brand hover:bg-brand hover:text-white',
  accent: 'border-transparent bg-accent text-white hover:bg-accent-strong',
  quiet: 'border-transparent bg-transparent text-ink-soft hover:bg-brand-soft hover:text-brand',
  danger: 'border-danger/20 bg-danger-soft text-danger hover:bg-danger hover:text-white',
}
const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-5 text-base',
  sm: 'min-h-9 px-3.5 text-sm',
}

function buttonClasses(variant: ButtonVariant, size: ButtonSize, className?: string): string {
  return cx(base, variants[variant], sizes[size], className)
}

interface StyleProps {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
}

/** Botón con las variantes del sistema de diseño. */
export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={buttonClasses(variant, size, className)} type={type} {...props} />
}

/** Enlace interno con aspecto de botón. */
export function ButtonLink({ variant = 'primary', size = 'md', className, ...props }: StyleProps & LinkProps) {
  return <Link className={buttonClasses(variant, size, className)} {...props} />
}

/** Enlace externo o de descarga con aspecto de botón. */
export function ButtonAnchor({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: StyleProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={buttonClasses(variant, size, className)} {...props} />
}
