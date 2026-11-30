import { ArrowDown, CalendarClock, CalendarDays, Check, Scissors, UserRound } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { errorMessage } from '../../../shared/api/errors'
import { turnState } from '../../../shared/booking/turnState'
import { businessToday, formatShortDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import type { TurnDetails } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Badge } from '../../../shared/ui/Badge'
import { Button, ButtonLink } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { Field } from '../../../shared/ui/Field'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { cx } from '../../../shared/ui/styles'
import { TextInput } from '../../../shared/ui/TextInput'
import { usePanelTurn, useRescheduleTurn, useTurnAvailability } from '../api/queries'

const AGENDA = '/panel/agenda'

function parseTurnId(raw?: string): number {
  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : 0
}

/** Mueve un turno a otra fecha u horario libre (RF-18). */
export function ReschedulePage() {
  const turnId = parseTurnId(useParams().turnoId)
  const turnQuery = usePanelTurn(turnId)
  const states = [
    [turnId === 0, <Alert key="id">El identificador del turno no es válido.</Alert>],
    [
      turnQuery.isPending,
      <EmptyState busy key="cargando">
        Cargando turno…
      </EmptyState>,
    ],
    [!turnQuery.data, <Alert key="error">{errorMessage(turnQuery.error, 'No se encontró el turno.')}</Alert>],
  ] as const
  const state = states.find(([applies]) => applies)

  return (
    <>
      <PageHeader
        actions={
          <ButtonLink to={AGENDA} variant="secondary">
            Cancelar
          </ButtonLink>
        }
        description="Elegí otro día y un horario libre. Al confirmar se verifica de nuevo que siga libre."
        eyebrow="Agenda"
        title="Reprogramar turno"
      />
      {state ? state[1] : turnQuery.data && <RescheduleForm turn={turnQuery.data} />}
    </>
  )
}

function RescheduleForm({ turn }: { turn: TurnDetails }) {
  const formId = useId()
  const navigate = useNavigate()
  const [date, setDate] = useState(businessToday)
  const [startTime, setStartTime] = useState('')
  const timesQuery = useTurnAvailability(turn.id, date)
  const reschedule = useRescheduleTurn(turn.id)
  const times = timesQuery.data ?? []
  const canConfirm = !reschedule.isPending && !timesQuery.isFetching && times.includes(startTime)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (canConfirm) {
      reschedule.mutate({ fecha: date, hora_inicio: startTime }, { onSuccess: () => navigate(AGENDA) })
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <Card>
        <form className="flex flex-col gap-5" id={formId} onSubmit={submit}>
          <h2 className="m-0 flex items-center gap-2.5 text-lg font-bold">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <CalendarClock aria-hidden="true" className="size-5" />
            </span>
            Nuevo horario
          </h2>
          <Field className="sm:max-w-xs" label="Nueva fecha">
            <TextInput
              icon={CalendarDays}
              onChange={(event) => {
                setDate(event.target.value)
                setStartTime('')
              }}
              required
              type="date"
              value={date}
            />
          </Field>
          <TimeChoices onChoose={setStartTime} query={timesQuery} selected={startTime} />
          <p className="m-0 rounded-xl bg-canvas px-4 py-3 text-sm text-ink-soft">
            El turno actual no cuenta como ocupado. El cambio no se le avisa al cliente: coordinalo por tu cuenta.
          </p>
        </form>
      </Card>
      <MoveSummary
        footer={
          <>
            {reschedule.error && <Alert>{errorMessage(reschedule.error, 'No se pudo reprogramar el turno.')}</Alert>}
            <Button className="w-full" disabled={!canConfirm} form={formId} type="submit">
              <Check aria-hidden="true" className="size-4" />
              {reschedule.isPending ? 'Validando…' : 'Confirmar reprogramación'}
            </Button>
          </>
        }
        next={startTime ? `${formatShortDate(date)} · ${startTime}` : undefined}
        turn={turn}
      />
    </div>
  )
}

interface TimeChoicesProps {
  query: ReturnType<typeof useTurnAvailability>
  selected: string
  onChoose: (time: string) => void
}

const chip = 'cursor-pointer rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums transition-colors'

/** Los horarios libres del día como botones, o por qué no hay. */
function TimeChoices({ query, selected, onChoose }: TimeChoicesProps) {
  const times = query.data ?? []
  const states = [
    [query.isFetching, <p key="cargando">Buscando horarios libres…</p>],
    [
      Boolean(query.error),
      <Alert key="error">{errorMessage(query.error, 'No se pudieron consultar los horarios libres.')}</Alert>,
    ],
    [times.length === 0, <p key="vacio">No quedan horarios libres ese día. Probá con otra fecha.</p>],
  ] as const
  const state = states.find(([applies]) => applies)
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">Horarios libres</span>
      {state ? (
        <div className="text-sm text-ink-soft" role="status">
          {state[1]}
        </div>
      ) : (
        <div aria-label="Horarios libres" className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-6" role="group">
          {times.map((time) => (
            <button
              aria-pressed={time === selected}
              className={cx(
                chip,
                time === selected
                  ? 'border-brand bg-brand text-white shadow-raised'
                  : 'border-line bg-surface hover:border-brand/50 hover:text-brand',
              )}
              key={time}
              onClick={() => onChoose(time)}
              type="button"
            >
              {time}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

interface MoveSummaryProps {
  turn: TurnDetails
  /** Fecha y hora elegidas, si ya hay una. */
  next?: string
  footer: ReactNode
}

/** El turno de hoy y a dónde se mueve, con el botón para confirmar. */
function MoveSummary({ turn, next, footer }: MoveSummaryProps) {
  const client = turn.cliente
  const state = turnState(turn.estado)
  return (
    <aside className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card lg:sticky lg:top-24">
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <span className="flex min-w-0 items-center gap-2 font-bold">
          <UserRound aria-hidden="true" className="size-4 shrink-0 text-brand" />
          <span className="truncate">{client ? `${client.nombre} ${client.apellido}` : 'Turno'}</span>
        </span>
        <Badge tone={state.tone}>{state.label}</Badge>
      </header>
      <div className="flex flex-col gap-2 px-5 py-5">
        <Slot label="Ahora" muted>
          {formatShortDate(turn.fecha)} · {turn.hora_inicio}
        </Slot>
        <ArrowDown aria-hidden="true" className="mx-auto size-5 text-ink-soft" />
        <Slot label="Pasa a">{next ?? 'Elegí un horario'}</Slot>
      </div>
      <dl className="m-0 flex flex-col gap-2 border-t border-line px-5 py-4 text-sm">
        <div className="text-ink-soft">
          <dt className="sr-only">Servicio</dt>
          <dd className="m-0 flex items-center gap-2">
            <Scissors aria-hidden="true" className="size-4" />
            <span>
              <strong className="text-ink">{turn.servicio.nombre}</strong> con {turn.profesional.nombre}
            </span>
          </dd>
        </div>
        {Number(turn.monto_sena) > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">Seña</dt>
            <dd className="m-0 font-semibold">
              {formatMoney(turn.monto_sena)} · {turn.sena_recibida ? 'validada' : 'pendiente'}
            </dd>
          </div>
        )}
      </dl>
      <footer className="flex flex-col gap-3 border-t border-line bg-canvas/50 px-5 py-4">{footer}</footer>
    </aside>
  )
}

function Slot({ label, muted = false, children }: { label: string; muted?: boolean; children: ReactNode }) {
  return (
    <div
      className={cx(
        'flex items-center justify-between gap-3 rounded-xl px-4 py-3',
        muted ? 'bg-canvas text-ink-soft' : 'border-2 border-dashed border-brand/40 bg-brand-soft/40 text-brand',
      )}
    >
      <span className="text-xs font-bold tracking-widest uppercase">{label}</span>
      <span className="text-base font-bold tabular-nums">{children}</span>
    </div>
  )
}
