import { Clock, Scissors, UserRound, Wallet } from 'lucide-react'
import { turnState } from '../../../shared/booking/turnState'
import { formatLongDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import type { TurnDetails } from '../../../shared/types/contracts'
import { cx } from '../../../shared/ui/styles'
import { CalendarTile, TicketCut } from '../../../shared/ui/Ticket'

/** Franja del ticket según el estado: verde confirmado, naranja esperando la seña. */
const TICKET_BANDS: Record<string, string> = {
  confirmado: 'from-accent to-[#2bb39b]',
  pendiente: 'from-[#c2410c] to-[#f59e0b]',
  cancelado: 'from-[#8f8da5] to-[#c9c7d8]',
}

/** El turno como ticket: servicio y profesional, cuándo y, en el talón, cuánto. */
export function TurnTicket({ turn }: { turn: TurnDetails }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-raised">
      <header
        className={cx(
          'relative overflow-hidden bg-linear-to-br px-6 py-5 text-white',
          TICKET_BANDS[turn.estado] ?? 'from-brand to-[#6d5dfc]',
        )}
      >
        <span aria-hidden="true" className="absolute -top-12 -right-10 size-36 rounded-full bg-white/10" />
        <div className="relative flex items-center justify-between gap-3">
          <p className="m-0 text-xs font-bold tracking-widest text-white/80 uppercase">Tu turno</p>
          <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold">
            {turnState(turn.estado).label}
          </span>
        </div>
        <h2 className="relative m-0 flex items-center gap-2 text-xl font-bold">
          <Scissors aria-hidden="true" className="size-5 shrink-0" /> {turn.servicio.nombre}
        </h2>
        <span className="relative mt-1 flex items-center gap-2 text-sm text-white/90">
          <UserRound aria-hidden="true" className="size-4" /> con {turn.profesional.nombre}
        </span>
      </header>
      <div className="flex items-center gap-4 px-6 py-5">
        <CalendarTile className="w-18" date={turn.fecha} />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-2 text-2xl font-bold tabular-nums">
            <Clock aria-hidden="true" className="size-5 text-brand" />
            {turn.hora_inicio} – {turn.hora_fin}
          </span>
          <span className="text-sm text-ink-soft first-letter:uppercase">{formatLongDate(turn.fecha)}</span>
        </div>
      </div>
      <TicketCut />
      <div className="px-6 py-5">
        <TurnTotals turn={turn} />
      </div>
    </article>
  )
}

/** Seña acordada (si hay) y total del servicio. */
function TurnTotals({ turn }: { turn: TurnDetails }) {
  return (
    <div className="flex flex-col gap-1.5">
      {Number(turn.monto_sena) > 0 && (
        <div className="flex items-center justify-between gap-4 text-sm text-brand">
          <span className="flex items-center gap-1.5">
            <Wallet aria-hidden="true" className="size-4" /> Seña acordada
          </span>
          <strong>{formatMoney(turn.monto_sena)}</strong>
        </div>
      )}
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm text-ink-soft">Total del servicio</span>
        <strong className="text-2xl text-ink">{formatMoney(turn.precio_cobrado)}</strong>
      </div>
    </div>
  )
}
