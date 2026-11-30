import { Check, Sun, Sunset } from 'lucide-react'
import { errorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { cx } from '../../../shared/ui/styles'
import { splitByDayPart } from '../model/booking'

interface TimeSlotsProps {
  hasSelection: boolean
  isLoading: boolean
  error: unknown
  times: string[]
  selectedTime: string
  onSelect: (time: string) => void
  onRetry: () => void
}

/** Horarios del día elegido, o el estado que corresponda mientras no los hay. */
export function TimeSlots(props: TimeSlotsProps) {
  const { hasSelection, isLoading, error, times } = props
  const states = [
    [!hasSelection, <EmptyState key="vacio">Elegí un día en el calendario para ver los horarios.</EmptyState>],
    [
      isLoading,
      <EmptyState busy key="cargando">
        Buscando horarios libres…
      </EmptyState>,
    ],
    [Boolean(error), <RetryPanel error={error} key="error" onRetry={props.onRetry} />],
    [
      times.length === 0,
      <EmptyState key="sin-horarios" title="No quedan horarios este día">
        Probá con otra fecha.
      </EmptyState>,
    ],
  ] as const
  const state = states.find(([applies]) => applies)
  return state ? state[1] : <TimeGroups {...props} />
}

function RetryPanel({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert>{errorMessage(error, 'No pudimos consultar los horarios de este día.')}</Alert>
      <Button onClick={onRetry} size="sm" variant="secondary">
        Reintentar
      </Button>
    </div>
  )
}

function TimeGroups({ times, selectedTime, onSelect }: TimeSlotsProps) {
  const { morning, afternoon } = splitByDayPart(times)
  const groups = [
    { title: 'Turnos de la mañana', icon: Sun, times: morning },
    { title: 'Turnos de la tarde', icon: Sunset, times: afternoon },
  ].filter((group) => group.times.length > 0)
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <section className="flex flex-col gap-2.5" key={group.title}>
          <h3 className="m-0 flex items-center gap-2 text-sm font-semibold text-ink">
            <group.icon aria-hidden="true" className="size-4 text-brand" />
            {group.title}
            <span className="ml-auto text-xs font-normal text-ink-soft">
              {group.times.length} {group.times.length === 1 ? 'horario' : 'horarios'}
            </span>
          </h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {group.times.map((time) => (
              <TimeButton key={time} onSelect={onSelect} selected={selectedTime === time} time={time} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

interface TimeButtonProps {
  time: string
  selected: boolean
  onSelect: (time: string) => void
}

function TimeButton({ time, selected, onSelect }: TimeButtonProps) {
  return (
    <button
      aria-pressed={selected}
      className={cx(
        'inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-base font-semibold transition-all',
        selected
          ? 'border-brand bg-brand text-white shadow-raised ring-4 ring-brand/20'
          : 'border-transparent bg-brand-soft/70 text-ink hover:border-brand/40 hover:bg-brand-soft hover:text-brand',
      )}
      onClick={() => onSelect(time)}
      type="button"
    >
      {selected && <Check aria-hidden="true" className="size-4" />}
      {time}
    </button>
  )
}
