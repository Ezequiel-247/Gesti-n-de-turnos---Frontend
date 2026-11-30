import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from './styles'

export interface Detail {
  icon: LucideIcon
  label: string
  value: ReactNode
}

/**
 * Lista de datos con ícono, etiqueta a la izquierda y valor a la derecha.
 * `dense` reduce los espacios para pantallas con varios bloques.
 */
export function DetailList({ items, dense = false }: { items: Detail[]; dense?: boolean }) {
  return (
    <dl className={cx('m-0 flex flex-col text-sm', dense ? 'gap-2' : 'gap-3')}>
      {items.map(({ icon: Icon, label, value }) => (
        <div className="flex items-center gap-3" key={label}>
          <span
            aria-hidden="true"
            className={cx(
              'grid shrink-0 place-items-center rounded-lg bg-brand-soft text-brand',
              dense ? 'size-7' : 'size-8',
            )}
          >
            <Icon className="size-4" />
          </span>
          <dt className="text-ink-soft">{label}</dt>
          <dd className="m-0 ml-auto text-right font-semibold text-ink first-letter:uppercase">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
