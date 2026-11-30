import { ArrowLeft, ArrowRight, CalendarDays, Clock, Hourglass } from 'lucide-react'
import { errorMessage } from '../../../shared/api/errors'
import { formatLongDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import type { AvailabilityDay, PublicService } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { EmptyState } from '../../../shared/ui/EmptyState'
import type { BookingFlow } from '../hooks/useBookingFlow'
import { canContinue } from '../model/booking'
import { Benefits } from './Benefits'
import { BandHeader } from './BandHeader'
import { BookingProgress } from './BookingFrame'
import { DayCalendar } from './DayCalendar'
import { SectionTitle } from './SectionTitle'
import { ServiceBand } from './ServiceBand'
import { TimeSlots } from './TimeSlots'

export interface LoadState<T> {
  data: T
  isLoading: boolean
  error: unknown
  retry: () => void
}

interface ScheduleStepProps {
  service: PublicService
  flow: BookingFlow
  daysState: LoadState<AvailabilityDay[]>
  timesState: LoadState<string[]>
  onContinue: () => void
  /** Aviso a mostrar arriba, por ejemplo si el horario elegido se ocupó. */
  notice?: string
}

/**
 * Paso 2: día y horario para el servicio ya elegido. En escritorio, calendario
 * y horarios van lado a lado para que todo entre sin desplazarse.
 */
export function ScheduleStep(props: ScheduleStepProps) {
  const { service, flow, daysState } = props
  const states = [
    [
      daysState.isLoading,
      <EmptyState busy key="cargando">
        Buscando días con lugar…
      </EmptyState>,
    ],
    [
      Boolean(daysState.error),
      <div className="flex flex-col items-start gap-3" key="error">
        <Alert>{errorMessage(daysState.error, 'No pudimos cargar el calendario.')}</Alert>
        <Button onClick={daysState.retry} variant="secondary">
          Reintentar
        </Button>
      </div>,
    ],
  ] as const
  const state = states.find(([applies]) => applies)
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pt-6 pb-6 sm:px-6 lg:pb-10">
      <BookingProgress step="schedule" withProfessional={flow.hasTeam} />
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">¿Cuándo te queda bien?</h1>
        <p className="m-0 text-base text-ink-soft">Mostramos solo los horarios con lugar para este servicio.</p>
      </div>
      {props.notice && (
        <Alert title={props.notice} tone="warning">
          Elegí otro horario: actualizamos la lista con los que siguen libres.
        </Alert>
      )}
      {state ? (
        state[1]
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <section className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-raised">
              <ServiceBand
                onChange={() => flow.goTo(previousStep(flow))}
                professional={flow.hasTeam ? flow.selection.professional?.nombre : undefined}
                service={service}
              >
                <ServiceFacts service={service} />
              </ServiceBand>
              <div className="flex flex-col gap-4 p-5 sm:p-6">
                <SectionTitle icon={CalendarDays} title="Elegí el día" />
                <DayCalendar days={daysState.data} flow={flow} />
              </div>
            </section>
            <Benefits className="hidden lg:flex" layout="stack" />
          </div>
          <TimesCard {...props} />
        </div>
      )}
    </main>
  )
}

/** Horarios del día elegido y el paso siguiente, juntos. */
function TimesCard({ flow, timesState, onContinue }: ScheduleStepProps) {
  const { date } = flow.selection
  const free = timesState.data.length
  return (
    <section className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-raised">
      <BandHeader
        aside={
          free > 0 &&
          !timesState.isLoading && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-[#7ef0d2]" />
              {free} {free === 1 ? 'turno libre' : 'turnos libres'}
            </span>
          )
        }
        icon={Clock}
        subtitle={date ? formatLongDate(date) : 'Primero elegí un día'}
        title="Elegí el horario"
      />
      <div className="flex flex-col gap-4 px-6 py-5">
        <div className="lg:max-h-[calc(100dvh-30rem)] lg:min-h-36 lg:overflow-y-auto lg:pr-1">
          <TimeSlots
            error={timesState.error}
            hasSelection={Boolean(date)}
            isLoading={timesState.isLoading}
            onRetry={timesState.retry}
            onSelect={flow.chooseTime}
            selectedTime={flow.selection.time}
            times={timesState.data}
          />
        </div>
        <p className="m-0 text-xs text-ink-soft">
          Los horarios se vuelven a verificar al confirmar, por si alguien reservó justo antes.
        </p>
      </div>
      <ContinueBar flow={flow} isLoadingTimes={timesState.isLoading} onContinue={onContinue} />
    </section>
  )
}

/** Duración y precio del servicio, como etiquetas sobre la franja. */
function ServiceFacts({ service }: { service: PublicService }) {
  return (
    <span className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold">
      <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1">
        <Hourglass aria-hidden="true" className="size-3.5" /> {service.duracion_minutos} min
      </span>
      <span className="rounded-full bg-white/20 px-2.5 py-1 tabular-nums">{formatMoney(service.precio)}</span>
    </span>
  )
}

/** El paso anterior: el profesional si se pidió elegirlo, si no el servicio. */
function previousStep(flow: BookingFlow) {
  return flow.asksProfessional ? 'professional' : 'service'
}

interface ContinueBarProps {
  flow: BookingFlow
  isLoadingTimes: boolean
  onContinue: () => void
}

/**
 * Elección actual y botón para seguir. En el celular queda fija abajo; en
 * escritorio, al pie de la tarjeta de horarios.
 */
function ContinueBar({ flow, isLoadingTimes, onContinue }: ContinueBarProps) {
  const { date, time } = flow.selection
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur lg:static lg:bg-canvas/50 lg:backdrop-blur-none">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6 lg:py-4">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs text-ink-soft">Tu elección</span>
          <strong className="truncate text-sm first-letter:uppercase sm:text-base">
            {date && time ? `${formatLongDate(date)} · ${time}` : 'Elegí día y horario'}
          </strong>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button aria-label="Volver" onClick={() => flow.goTo(previousStep(flow))} variant="soft">
            <ArrowLeft aria-hidden="true" className="size-5" /> <span className="hidden sm:inline">Volver</span>
          </Button>
          <Button disabled={!canContinue(flow.selection, isLoadingTimes)} onClick={onContinue}>
            Continuar <ArrowRight aria-hidden="true" className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
