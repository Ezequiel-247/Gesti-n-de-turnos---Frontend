import { Pencil, Scissors } from 'lucide-react'
import type { ReactNode } from 'react'
import type { PublicService } from '../../../shared/types/contracts'
import { cx } from '../../../shared/ui/styles'
import { initials } from '../model/professionals'

interface ServiceBandProps {
  service: PublicService
  /** Nombre del profesional, si el cliente eligió uno. */
  professional?: string
  onChange: () => void
  /** Datos extra debajo del nombre, por ejemplo duración y precio. */
  children?: ReactNode
  className?: string
}

/** Franja violeta con el servicio elegido, quién atiende y el botón para cambiarlo. */
export function ServiceBand({ service, professional, onChange, children, className }: ServiceBandProps) {
  return (
    <header
      className={cx('relative overflow-hidden bg-linear-to-br from-brand to-[#6d5dfc] px-6 py-5 text-white', className)}
    >
      <span aria-hidden="true" className="absolute -top-12 -right-10 size-36 rounded-full bg-white/10" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="m-0 text-xs font-bold tracking-widest text-white/75 uppercase">Tu turno</p>
          <h2 className="m-0 flex items-center gap-2 text-xl font-bold">
            <Scissors aria-hidden="true" className="size-5 shrink-0" />
            <span className="truncate">{service.nombre}</span>
          </h2>
          {professional && (
            <span className="mt-1 flex items-center gap-2 text-sm text-white/90">
              <span
                aria-hidden="true"
                className="grid size-6 place-items-center rounded-full bg-white/20 text-[0.65rem] font-bold"
              >
                {initials(professional)}
              </span>
              con {professional}
            </span>
          )}
          {children}
        </div>
        <button
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-white/15 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/25"
          onClick={onChange}
          type="button"
        >
          <Pencil aria-hidden="true" className="size-3.5" /> Cambiar
        </button>
      </div>
    </header>
  )
}
