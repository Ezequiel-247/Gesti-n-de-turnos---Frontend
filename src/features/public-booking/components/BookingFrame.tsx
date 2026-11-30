import { Check, MapPin, Phone } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PublicBusiness } from '../../../shared/types/contracts'
import { ButtonAnchor } from '../../../shared/ui/Button'
import { cx } from '../../../shared/ui/styles'
import { WhatsAppIcon } from '../../../shared/ui/WhatsAppIcon'
import { usePublicServices } from '../api/queries'
import type { BookingStep } from '../hooks/useBookingFlow'
import { businessWhatsAppLink } from '../model/business'
import { Benefits } from './Benefits'

/**
 * Marco de las pantallas públicas: encabezado con contacto, fondo y pie con
 * los datos del negocio. En escritorio ocupa exactamente la pantalla (app
 * shell): solo la zona central se desplaza, y únicamente si no entra. Los
 * beneficios van al final en el celular; en escritorio cada paso los ubica en
 * su espacio libre. Los datos del negocio salen de la caché de servicios, así
 * sirve también fuera del flujo de reserva.
 */
interface BookingFrameProps {
  children: ReactNode
  /**
   * El paso tiene una barra de acción fija abajo (celular y tablet): se
   * reserva su alto al final de la página para que no tape el pie.
   */
  withBottomBar?: boolean
}

export function BookingFrame({ children, withBottomBar = false }: BookingFrameProps) {
  const business = usePublicServices().data?.negocio ?? null
  return (
    <div
      className={cx('flex min-h-dvh flex-col bg-canvas font-sans text-ink lg:h-dvh lg:pb-0', withBottomBar && 'pb-20')}
    >
      <BookingHeader business={business} />
      <div className="relative min-h-0 flex-1">
        {/*
          Degradés decorativos en las esquinas. Van en su propia capa recortada:
          si quedaran dentro de la zona desplazable, la parte que sobresale del
          borde sumaría altura y aparecería una barra de desplazamiento vacía.
        */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute -top-40 -left-40 size-[32rem] rounded-full bg-brand-soft blur-3xl" />
          <span className="absolute -right-40 -bottom-40 size-[32rem] rounded-full bg-accent-soft/70 blur-3xl" />
        </div>
        <div className="relative h-full lg:overflow-y-auto">
          {children}
          <Benefits className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:hidden" layout="strip" />
        </div>
      </div>
      <BookingFooter business={business} />
    </div>
  )
}

function BookingHeader({ business }: { business: PublicBusiness | null }) {
  const name = business?.nombre || 'Reservas'
  const whatsapp = businessWhatsAppLink(business)
  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link className="flex min-w-0 items-center gap-3 text-ink no-underline" to="/">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-lg font-bold text-white shadow-raised">
            {name[0].toUpperCase()}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <strong className="truncate text-base">{name}</strong>
            <small className="truncate text-xs text-ink-soft">{business?.rubro || 'Reservas online'}</small>
          </span>
        </Link>
        {whatsapp && (
          <ButtonAnchor href={whatsapp} rel="noreferrer" size="sm" target="_blank" variant="soft">
            <WhatsAppIcon className="size-4" />
            <span className="hidden sm:inline">Consultar por WhatsApp</span>
            <span className="sm:hidden">WhatsApp</span>
          </ButtonAnchor>
        )}
      </div>
    </header>
  )
}

function BookingFooter({ business }: { business: PublicBusiness | null }) {
  return (
    <footer className="shrink-0 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:py-2.5">
        <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-4">
          <strong className="text-ink">{business?.nombre || 'Reservas online'}</strong>
          {business?.direccion && (
            <span className="flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-4" /> {business.direccion}
            </span>
          )}
        </div>
        {business?.telefono && (
          <a
            className="flex items-center gap-1.5 text-ink-soft no-underline hover:text-brand"
            href={`tel:${business.telefono}`}
          >
            <Phone aria-hidden="true" className="size-4" /> {business.telefono}
          </a>
        )}
      </div>
    </footer>
  )
}

const STEPS: { step: BookingStep; label: string }[] = [
  { step: 'service', label: 'Servicio' },
  { step: 'professional', label: 'Profesional' },
  { step: 'schedule', label: 'Fecha y horario' },
  { step: 'details', label: 'Tus datos' },
  { step: 'review', label: 'Confirmar' },
]

interface BookingProgressProps {
  step: BookingStep
  /** Con un solo profesional en el negocio, el paso "Profesional" no existe. */
  withProfessional: boolean
}

/** Pasos con línea de progreso: lo completado se pinta del color de la marca. */
export function BookingProgress({ step, withProfessional }: BookingProgressProps) {
  const steps = STEPS.filter((item) => withProfessional || item.step !== 'professional')
  const current = steps.findIndex((item) => item.step === step)
  return (
    <nav aria-label="Pasos de la reserva">
      <p className="m-0 mb-2 text-xs font-semibold text-brand sm:hidden">
        Paso {current + 1} de {steps.length}: {steps[current].label}
      </p>
      <ol className="m-0 flex list-none items-center p-0">
        {steps.map(({ label }, index) => (
          <Fragment key={label}>
            {index > 0 && (
              <li
                aria-hidden="true"
                className={cx('mx-2 h-0.5 flex-1 rounded-full', index <= current ? 'bg-brand' : 'bg-line')}
              />
            )}
            <li className="flex items-center gap-2" aria-current={index === current ? 'step' : undefined}>
              <StepMarker done={index < current} number={index + 1} active={index === current} />
              <span
                className={cx(
                  'hidden text-sm font-semibold whitespace-nowrap sm:inline',
                  index === current ? 'text-brand' : 'text-ink-soft',
                )}
              >
                {label}
              </span>
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}

function StepMarker({ done, active, number }: { done: boolean; active: boolean; number: number }) {
  const reached = done || active
  return (
    <span
      className={cx(
        'grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors',
        reached ? 'bg-brand text-white' : 'bg-surface text-ink-soft ring-1 ring-line',
        active && 'ring-4 ring-brand/20',
      )}
    >
      {done ? <Check aria-hidden="true" className="size-4" /> : number}
    </span>
  )
}
