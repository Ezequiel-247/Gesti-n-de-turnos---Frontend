import { formatShortMonth, formatWeekday } from '../format/dates'
import { cx } from './styles'

/** Hoja de calendario con el día de la semana, el número y el mes. */
export function CalendarTile({ date, className }: { date: string; className?: string }) {
  return (
    <div
      aria-label={`${formatWeekday(date, 'long')} ${Number(date.slice(8))} de ${formatShortMonth(date)}`}
      className={cx(
        'flex shrink-0 flex-col overflow-hidden rounded-2xl border border-line text-center shadow-card',
        className,
      )}
      role="img"
    >
      <span className="bg-brand py-1 text-xs font-bold tracking-wide text-white uppercase">{formatWeekday(date)}</span>
      <span className="pt-1 text-3xl leading-tight font-bold">{Number(date.slice(8))}</span>
      <span className="pb-1.5 text-xs font-semibold text-ink-soft uppercase">{formatShortMonth(date)}</span>
    </div>
  )
}

/** Línea punteada con muescas a los costados, como el corte de un ticket. */
export function TicketCut() {
  return (
    <div aria-hidden="true" className="relative flex items-center">
      <span className="absolute -left-3 size-6 rounded-full bg-canvas" />
      <span className="mx-6 flex-1 border-t-2 border-dashed border-line" />
      <span className="absolute -right-3 size-6 rounded-full bg-canvas" />
    </div>
  )
}
