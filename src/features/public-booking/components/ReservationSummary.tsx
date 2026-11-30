import { Clock, Hourglass } from 'lucide-react'
import { depositApplies } from '../../../shared/booking/deposit'
import { formatMoney } from '../../../shared/format/money'
import type { PublicService } from '../../../shared/types/contracts'
import { CalendarTile, TicketCut } from '../../../shared/ui/Ticket'
import type { BookingSelection } from '../model/booking'
import { ServiceBand } from './ServiceBand'

interface ReservationSummaryProps {
  selection: BookingSelection
  service: PublicService
  onChange: () => void
}

/** Resumen lateral del turno elegido, con forma de ticket, mientras se completan los datos. */
export function ReservationSummary({ selection, service, onChange }: ReservationSummaryProps) {
  return (
    <aside className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-raised">
      <ServiceBand onChange={onChange} professional={selection.professional?.nombre} service={service} />
      <div className="flex items-center gap-4 px-6 py-5">
        {selection.date && <CalendarTile className="w-18" date={selection.date} />}
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-2xl font-bold tabular-nums">
            <Clock aria-hidden="true" className="size-5 text-brand" />
            {selection.time || '—'}
          </span>
          <span className="flex items-center gap-2 text-sm text-ink-soft">
            <Hourglass aria-hidden="true" className="size-4" />
            Dura {service.duracion_minutos} minutos
          </span>
        </div>
      </div>
      <TicketCut />
      <div className="px-6 py-5">
        <PaymentTotals selection={selection} service={service} />
      </div>
    </aside>
  )
}

/** Seña a pagar (si aplica) y total del servicio. */
export function PaymentTotals({ selection, service }: { selection: BookingSelection; service: PublicService }) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      {depositApplies(service, selection.wantsOptionalDeposit) && (
        <div className="flex justify-between gap-4 rounded-lg bg-brand-soft px-3 py-2 text-brand">
          <span>Seña a pagar ahora</span>
          <strong className="tabular-nums">{formatMoney(selection.depositAmount)}</strong>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-ink-soft">Total del servicio</span>
        <strong className="text-xl tabular-nums">{formatMoney(service.precio)}</strong>
      </div>
    </div>
  )
}
