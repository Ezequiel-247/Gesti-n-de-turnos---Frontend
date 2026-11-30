import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatMonth, formatWeekday } from '../../../shared/format/dates'
import type { AvailabilityDay } from '../../../shared/types/contracts'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { cx } from '../../../shared/ui/styles'
import type { BookingFlow } from '../hooks/useBookingFlow'

interface DayCalendarProps {
  days: AvailabilityDay[]
  flow: BookingFlow
}

const arrowClasses = cx(
  'grid size-10 cursor-pointer place-items-center rounded-full border border-line bg-surface text-lg text-ink',
  'hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40',
)

/** Semana visible del calendario, con navegación y días sin lugar deshabilitados. */
export function DayCalendar({ days, flow }: DayCalendarProps) {
  const firstVisible = days[flow.weekStart]
  const noRoom = days.every((day) => day.completo)
  return noRoom ? (
    <EmptyState title="No quedan días con lugar">
      En las próximas semanas no hay turnos libres para esta elección. Probá con otro profesional o escribile al
      negocio.
    </EmptyState>
  ) : (
    <div className="@container flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <strong className="block text-base first-letter:uppercase">
          {firstVisible ? formatMonth(firstVisible.fecha) : ''}
        </strong>
        <div className="flex gap-2">
          <button
            aria-label="Semana anterior"
            className={arrowClasses}
            disabled={!flow.canGoBack}
            onClick={() => flow.moveWeek(-1)}
            type="button"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button
            aria-label="Semana siguiente"
            className={arrowClasses}
            disabled={!flow.canGoForward}
            onClick={() => flow.moveWeek(1)}
            type="button"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {flow.visibleDays.map((day) => (
          <DayButton
            day={day}
            key={day.fecha}
            onChoose={flow.chooseDate}
            selected={flow.selection.date === day.fecha}
          />
        ))}
      </div>
    </div>
  )
}

interface DayButtonProps {
  day: AvailabilityDay
  selected: boolean
  onChoose: (day: AvailabilityDay) => void
}

function dayButtonClasses(selected: boolean, full: boolean): string {
  const available = selected
    ? 'border-brand bg-brand text-white shadow-raised'
    : 'border-transparent bg-surface text-ink shadow-card hover:border-brand/40 hover:text-brand'
  return cx(
    'flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1 py-2.5 transition-all',
    full ? 'cursor-not-allowed border-transparent bg-canvas text-ink-soft/60' : available,
  )
}

function DayButton({ day, selected, onChoose }: DayButtonProps) {
  return (
    <button
      aria-label={`${formatWeekday(day.fecha, 'long')} ${Number(day.fecha.slice(8, 10))}${day.completo ? ', sin turnos' : ''}`}
      aria-pressed={selected}
      className={dayButtonClasses(selected, day.completo)}
      disabled={day.completo}
      onClick={() => onChoose(day)}
      type="button"
    >
      <span className="text-xs font-semibold uppercase">{formatWeekday(day.fecha).replace('.', '')}</span>
      <strong className="text-lg leading-none sm:text-xl">{day.fecha.slice(8, 10)}</strong>
      {day.completo ? (
        <span className="hidden text-xs @md:block">Sin turnos</span>
      ) : (
        <span aria-hidden="true" className={cx('size-1.5 rounded-full', selected ? 'bg-accent-soft' : 'bg-accent')} />
      )}
    </button>
  )
}
