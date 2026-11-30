import { ArrowRight, Clock, Info, Lightbulb } from 'lucide-react'
import { createElement } from 'react'
import { errorMessage } from '../../../shared/api/errors'
import { formatMoney } from '../../../shared/format/money'
import type { PublicBusiness, PublicService } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { cx } from '../../../shared/ui/styles'
import type { BookingFlow } from '../hooks/useBookingFlow'
import { serviceIcon } from '../model/serviceIcon'
import { BookingProgress } from './BookingFrame'
import { ChoiceCard } from './ChoiceCard'

interface ServiceStepProps {
  business: PublicBusiness | null
  services: PublicService[]
  isLoading: boolean
  loadError: unknown
  onReload: () => void
  flow: BookingFlow
}

/** Paso 1: elegir el servicio. La fecha y el horario se muestran después. */
export function ServiceStep(props: ServiceStepProps) {
  const { business, services, isLoading, loadError, flow } = props
  const isEmpty = !isLoading && !loadError && services.length === 0
  const states = [
    [
      isLoading,
      <EmptyState busy key="cargando">
        Cargando servicios…
      </EmptyState>,
    ],
    [Boolean(loadError), <LoadError error={loadError} key="error" onReload={props.onReload} />],
    [
      isEmpty,
      <EmptyState key="vacio">
        {business
          ? 'En este momento no hay servicios para reservar.'
          : 'Este negocio todavía no está recibiendo reservas online.'}
      </EmptyState>,
    ],
  ] as const
  const state = states.find(([applies]) => applies)
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-5 pb-6 sm:px-6">
      <BookingProgress step="service" withProfessional={flow.hasTeam} />
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-3xl font-extrabold tracking-tight sm:text-4xl">¿Qué te querés hacer?</h1>
        <p className="m-0 text-base text-ink-soft sm:text-lg">
          Elegí el servicio y después te mostramos los días y horarios libres.
        </p>
      </div>
      {state ? state[1] : <ServiceChoice business={business} flow={flow} services={services} />}
    </main>
  )
}

function LoadError({ error, onReload }: { error: unknown; onReload: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert title="No pudimos cargar los servicios.">
        {errorMessage(error, 'Revisá tu conexión e intentá de nuevo.')}
      </Alert>
      <Button onClick={onReload} variant="secondary">
        Intentar de nuevo
      </Button>
    </div>
  )
}

function ServiceChoice({ business, services, flow }: Omit<ServiceStepProps, 'isLoading' | 'loadError' | 'onReload'>) {
  const chosen = flow.selection.service
  const hours = business?.plazo_cancelacion_horas
  return (
    <>
      <div aria-label="Servicios" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup">
        {services.map((service, index) => (
          <ServiceCard
            available={flow.isBookable(service)}
            key={service.id}
            position={index}
            onChoose={() => flow.chooseService(service.id)}
            selected={chosen?.id === service.id}
            service={service}
          />
        ))}
      </div>
      <div className="flex items-center gap-4 rounded-2xl bg-brand-soft/70 px-5 py-3.5">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-card"
        >
          <Lightbulb className="size-5" />
        </span>
        <p className="m-0 text-sm leading-relaxed text-ink-soft">
          <strong className="block text-ink">La disponibilidad depende del servicio</strong>
          Cada servicio tiene su propia duración. Los más largos necesitan más tiempo libre seguido, por eso pueden
          tener menos horarios disponibles.
        </p>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 flex items-center gap-2 text-sm text-ink-soft">
          <Info aria-hidden="true" className="size-4 shrink-0" />
          {hours == null
            ? 'Para cancelar o cambiar el turno, comunicate con el negocio.'
            : `Podés cancelar online hasta ${hours} horas antes del turno.`}
        </p>
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 p-4 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <Button
            className="w-full lg:w-auto"
            disabled={!chosen}
            onClick={() => flow.goTo(flow.asksProfessional ? 'professional' : 'schedule')}
          >
            Elegir día y horario <ArrowRight aria-hidden="true" className="size-5" />
          </Button>
        </div>
      </div>
    </>
  )
}

interface ServiceCardProps {
  service: PublicService
  /** Algún profesional activo hace el servicio. */
  available: boolean
  selected: boolean
  /** Lugar en la lista: elige el color de la franja. */
  position: number
  onChoose: () => void
}

const DEPOSIT_BADGES = {
  obligatoria: 'bg-warning-soft text-warning',
  opcional: 'bg-brand-soft text-brand',
}

/** Ícono representativo del servicio según su nombre. */
function ServiceGlyph({ name, className }: { name: string; className: string }) {
  return createElement(serviceIcon(name), { 'aria-hidden': true, className })
}

function ServiceCard({ service, position, selected, available, onChoose }: ServiceCardProps) {
  const badge = service.modalidad_sena === 'sin_sena' ? undefined : DEPOSIT_BADGES[service.modalidad_sena]
  return (
    <ChoiceCard
      available={available}
      emblem={<ServiceGlyph className="size-6" name={service.nombre} />}
      emblemShape="square"
      onChoose={onChoose}
      position={position}
      selected={selected}
    >
      <strong className="text-lg leading-snug text-ink">{service.nombre}</strong>
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <strong className="text-2xl text-ink tabular-nums">{formatMoney(service.precio)}</strong>
        <span className="flex items-center gap-1.5 text-sm text-ink-soft">
          <Clock aria-hidden="true" className="size-4" /> {service.duracion_minutos} min
        </span>
      </span>
      {!available && <span className="text-xs font-semibold text-ink-soft">No disponible por ahora</span>}
      {badge && (
        <span
          className={cx(
            'mt-auto inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
            badge,
          )}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {service.modalidad_sena_label} · desde {formatMoney(service.monto_sena)}
        </span>
      )}
    </ChoiceCard>
  )
}
