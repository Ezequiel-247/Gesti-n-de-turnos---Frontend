import { ArrowDown, ArrowRight, Clock, Coffee, Moon, Plus } from 'lucide-react'
import type { AdminSchedule } from '../../../../shared/types/contracts'
import { Button } from '../../../../shared/ui/Button'
import { cx } from '../../../../shared/ui/styles'
import {
  formatHours,
  openMinutes,
  positionIn,
  timelineBounds,
  WEEK_DAYS,
  type TimelineBounds,
} from '../model/schedules'

interface WeekTimelineProps {
  schedules: AdminSchedule[]
  isBusy: boolean
  onAdd: (day: number) => void
  onOpen: (schedule: AdminSchedule) => void
}

const ROW_COLUMNS = 'md:grid-cols-[10rem_minmax(0,1fr)_7rem]'

/** La semana como línea de tiempo: un renglón por día con sus franjas y descansos. */
export function WeekTimeline({ schedules, isBusy, onAdd, onOpen }: WeekTimelineProps) {
  const bounds = timelineBounds(schedules)
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <HourRuler bounds={bounds} />
      {WEEK_DAYS.map((day) => (
        <DayRow
          bounds={bounds}
          day={day}
          isBusy={isBusy}
          key={day.value}
          onAdd={() => onAdd(day.value)}
          onOpen={onOpen}
          schedules={schedules.filter((schedule) => schedule.dia_semana === day.value)}
        />
      ))}
      <Legend />
    </div>
  )
}

/** Horas de referencia sobre las filas; cada dos horas si la escala es larga. */
function HourRuler({ bounds }: { bounds: TimelineBounds }) {
  const step = bounds.to - bounds.from > 12 ? 2 : 1
  const hours = Array.from(
    { length: Math.floor((bounds.to - bounds.from) / step) + 1 },
    (_, i) => bounds.from + i * step,
  )
  return (
    <div
      aria-hidden="true"
      className={cx('hidden items-end gap-x-5 border-b border-line bg-canvas/50 px-5 py-2.5 md:grid', ROW_COLUMNS)}
    >
      <div className="flex h-9 items-end justify-between pb-2 text-xs font-bold tracking-wider text-ink-soft uppercase">
        <span className="flex items-center gap-1">
          Día <ArrowDown className="size-3.5" />
        </span>
        <span className="flex items-center gap-1">
          <Clock className="size-3.5" /> Hora <ArrowRight className="size-3.5" />
        </span>
      </div>
      <div className="relative h-9">
        {hours.map((hour) => (
          <span
            className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center gap-0.5 first:translate-x-0 first:items-start last:-translate-x-full last:items-end"
            key={hour}
            style={{ left: `${positionIn(`${hour}:00`, bounds)}%` }}
          >
            <span className="text-xs font-semibold text-ink tabular-nums">{String(hour).padStart(2, '0')}:00</span>
            <span className="h-1.5 w-px bg-field" />
          </span>
        ))}
      </div>
      <span />
    </div>
  )
}

/** Qué significa cada color de la grilla. */
function Legend() {
  const items = [
    { swatch: 'bg-brand', label: 'Atiende' },
    { swatch: 'bg-[repeating-linear-gradient(135deg,#f59e0b_0_4px,#fbbf24_4px_8px)]', label: 'Descanso' },
    { swatch: 'border border-dashed border-field bg-surface', label: 'Cerrado' },
  ]
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line bg-canvas/50 px-5 py-2.5 text-xs font-semibold text-ink-soft">
      {items.map((item) => (
        <span className="flex items-center gap-1.5" key={item.label}>
          <span aria-hidden="true" className={cx('h-3 w-5 rounded', item.swatch)} />
          {item.label}
        </span>
      ))}
      <span className="ml-auto">Cada línea vertical es una hora</span>
    </div>
  )
}

interface DayRowProps {
  day: { value: number; label: string }
  schedules: AdminSchedule[]
  bounds: TimelineBounds
  isBusy: boolean
  onAdd: () => void
  onOpen: (schedule: AdminSchedule) => void
}

function DayRow({ day, schedules, bounds, isBusy, onAdd, onOpen }: DayRowProps) {
  const headingId = `schedule-day-${day.value}`
  const closed = schedules.length === 0
  const breaks = schedules.flatMap((schedule) => schedule.descansos)
  return (
    <section
      aria-labelledby={headingId}
      className={cx('grid items-center gap-x-5 gap-y-2 border-b border-line px-5 py-4 last:border-b-0', ROW_COLUMNS)}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cx(
            'grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold',
            closed ? 'bg-canvas text-ink-soft' : 'bg-brand-soft text-brand',
          )}
        >
          {closed ? <Moon className="size-4" /> : day.label.slice(0, 2)}
        </span>
        <div className="flex flex-col leading-tight">
          <h2 className="m-0 text-base font-bold" id={headingId}>
            {day.label}
          </h2>
          <span className="text-xs text-ink-soft">{closed ? 'Cerrado' : daySummary(schedules)}</span>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Track bounds={bounds} closed={closed} day={day.label} onOpen={onOpen} schedules={schedules} />
        {breaks.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-warning">
            {breaks.map((rest) => (
              <span className="flex items-center gap-1" key={rest.id}>
                <Coffee aria-hidden="true" className="size-3.5" /> Descanso {rest.hora_inicio}–{rest.hora_fin}
              </span>
            ))}
          </div>
        )}
      </div>
      <Button
        aria-label={`Agregar franja el ${day.label.toLowerCase()}`}
        data-tour="franja-dia"
        className="justify-self-start md:justify-self-end"
        disabled={isBusy}
        onClick={onAdd}
        size="sm"
        variant="soft"
      >
        <Plus aria-hidden="true" className="size-4" /> Franja
      </Button>
    </section>
  )
}

function daySummary(schedules: AdminSchedule[]): string {
  const count = `${schedules.length} ${schedules.length === 1 ? 'franja' : 'franjas'}`
  return `${count} · ${formatHours(openMinutes(schedules))}`
}

interface TrackProps {
  day: string
  schedules: AdminSchedule[]
  bounds: TimelineBounds
  closed: boolean
  onOpen: (schedule: AdminSchedule) => void
}

/** Pista del día con una línea por hora; cada franja es un botón que abre su edición. */
function Track({ day, schedules, bounds, closed, onOpen }: TrackProps) {
  const hours = Array.from({ length: bounds.to - bounds.from - 1 }, (_, i) => `${bounds.from + i + 1}:00`)
  return (
    <div className={cx('relative h-11 rounded-xl', closed ? 'border border-dashed border-field/50' : 'bg-canvas')}>
      {hours.map((hour) => (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 w-px bg-line"
          key={hour}
          style={{ left: `${positionIn(hour, bounds)}%` }}
        />
      ))}
      {schedules.map((schedule) => (
        <ScheduleBlock bounds={bounds} day={day} key={schedule.id} onOpen={onOpen} schedule={schedule} />
      ))}
    </div>
  )
}

interface ScheduleBlockProps {
  day: string
  schedule: AdminSchedule
  bounds: TimelineBounds
  onOpen: (schedule: AdminSchedule) => void
}

function ScheduleBlock({ day, schedule, bounds, onOpen }: ScheduleBlockProps) {
  const breaks = schedule.descansos.map((rest) => `descanso de ${rest.hora_inicio} a ${rest.hora_fin}`)
  const label = [`Editar franja del ${day.toLowerCase()}, de ${schedule.hora_inicio} a ${schedule.hora_fin}`, ...breaks]
  return (
    <>
      <button
        aria-label={label.join(', ')}
        data-tour="franja"
        className="absolute inset-y-1 flex cursor-pointer items-center overflow-hidden rounded-lg border-0 bg-brand px-3 text-sm font-semibold whitespace-nowrap text-white shadow-card transition-colors hover:bg-brand-strong"
        onClick={() => onOpen(schedule)}
        style={segment(schedule, bounds)}
        type="button"
      >
        {schedule.hora_inicio}–{schedule.hora_fin}
      </button>
      {schedule.descansos.map((rest) => (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 grid place-items-center bg-[repeating-linear-gradient(135deg,#f59e0b_0_6px,#fbbf24_6px_12px)] text-white"
          key={rest.id}
          style={segment(rest, bounds)}
        >
          <Coffee className="size-3.5" />
        </span>
      ))}
    </>
  )
}

function segment(range: { hora_inicio: string; hora_fin: string }, bounds: TimelineBounds) {
  const start = positionIn(range.hora_inicio, bounds)
  return { left: `${start}%`, width: `${positionIn(range.hora_fin, bounds) - start}%` }
}
