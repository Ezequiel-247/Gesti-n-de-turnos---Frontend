import { CalendarDays, Check, Clock, Phone, Plus, Scissors, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatMoney } from '../../../../shared/format/money'
import type { TurnDetails } from '../../../../shared/types/contracts'
import { Badge } from '../../../../shared/ui/Badge'
import { Button, ButtonLink } from '../../../../shared/ui/Button'
import type { Tone } from '../../../../shared/ui/styles'
import { CalendarTile, TicketCut } from '../../../../shared/ui/Ticket'
import { stateLabel } from '../../agenda/model/turns'

interface ManualBookingResultProps {
  turn: TurnDetails
  /** Vuelve al formulario vacío para cargar otro turno. */
  onCreateAnother: () => void
}

const STATE_TONES: Record<string, Tone> = { confirmado: 'success', pendiente: 'warning', cancelado: 'danger' }

/** Comprobante del turno manual recién registrado, con forma de ticket. */
export function ManualBookingResult({ turn, onCreateAnother }: ManualBookingResultProps) {
  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-surface shadow-raised">
      <header className="relative flex items-center gap-4 overflow-hidden bg-linear-to-br from-accent to-[#2bb39b] px-6 py-6 text-white sm:px-8">
        <span aria-hidden="true" className="absolute -top-10 -right-10 size-40 rounded-full bg-white/10" />
        <span aria-hidden="true" className="absolute right-24 -bottom-8 size-20 rounded-full bg-white/10" />
        <span className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-accent shadow-card">
          <Check aria-hidden="true" className="size-8" strokeWidth={3} />
        </span>
        <div className="relative flex flex-col gap-0.5">
          <p className="m-0 text-xs font-bold tracking-widest text-white/80 uppercase">Turno registrado</p>
          <h1 className="m-0 text-2xl font-bold sm:text-3xl">Listo, quedó guardado.</h1>
          <p className="m-0 text-sm text-white/85">Ya figura en la agenda de {turn.profesional.nombre}.</p>
        </div>
      </header>
      <WhenAndWhat turn={turn} />
      <TicketCut />
      <div className="grid gap-5 px-6 py-5 sm:grid-cols-2 sm:px-8">
        <ClientBlock turn={turn} />
        <PaymentBlock turn={turn} />
      </div>
      <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-canvas/50 px-6 py-4 sm:px-8">
        <Button onClick={onCreateAnother} variant="secondary">
          <Plus aria-hidden="true" className="size-4" /> Cargar otro turno
        </Button>
        <ButtonLink to="/panel/agenda">
          <CalendarDays aria-hidden="true" className="size-4" /> Ver en la agenda
        </ButtonLink>
      </footer>
    </article>
  )
}

/** Hoja de calendario con el día, el horario, el servicio y el estado. */
function WhenAndWhat({ turn }: { turn: TurnDetails }) {
  return (
    <div className="flex items-center gap-5 px-6 py-6 sm:px-8">
      <CalendarTile className="w-20" date={turn.fecha} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-center gap-2 text-2xl font-bold tabular-nums">
          <Clock aria-hidden="true" className="size-5 text-brand" />
          {turn.hora_inicio} – {turn.hora_fin}
        </span>
        <span className="flex items-center gap-2 text-ink-soft">
          <Scissors aria-hidden="true" className="size-4" />
          <span className="truncate">
            <strong className="text-ink">{turn.servicio.nombre}</strong> con {turn.profesional.nombre}
          </span>
        </span>
      </div>
      <Badge tone={STATE_TONES[turn.estado] ?? 'neutral'}>{stateLabel(turn.estado)}</Badge>
    </div>
  )
}

function BlockTitle({ children }: { children: ReactNode }) {
  return <h2 className="m-0 text-xs font-bold tracking-widest text-ink-soft uppercase">{children}</h2>
}

function ClientBlock({ turn }: { turn: TurnDetails }) {
  const client = turn.cliente
  return (
    <section className="flex flex-col gap-2">
      <BlockTitle>Cliente</BlockTitle>
      {client && (
        <>
          <span className="flex items-center gap-2 font-semibold">
            <UserRound aria-hidden="true" className="size-4 text-brand" />
            {client.nombre} {client.apellido}
          </span>
          <a
            className="flex w-fit items-center gap-2 text-sm text-ink-soft no-underline hover:text-brand"
            href={`tel:${client.telefono}`}
          >
            <Phone aria-hidden="true" className="size-4" />
            {client.telefono}
          </a>
          {client.reservado_por && <span className="text-sm text-ink-soft">Lo pidió {client.reservado_por}</span>}
        </>
      )}
    </section>
  )
}

function PaymentBlock({ turn }: { turn: TurnDetails }) {
  const hasDeposit = Number(turn.monto_sena) > 0
  return (
    <section className="flex flex-col gap-2">
      <BlockTitle>Pago</BlockTitle>
      <dl className="m-0 flex flex-col gap-1.5 text-sm">
        <AmountRow label="Total del servicio" value={formatMoney(turn.precio_cobrado)} />
        {hasDeposit && <AmountRow label="Seña acordada" value={formatMoney(turn.monto_sena)} />}
      </dl>
      {hasDeposit && (
        <p className="m-0 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
          La seña queda pendiente hasta que registres y valides el pago.
        </p>
      )}
    </section>
  )
}

function AmountRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="m-0 font-semibold tabular-nums">{value}</dd>
    </div>
  )
}
