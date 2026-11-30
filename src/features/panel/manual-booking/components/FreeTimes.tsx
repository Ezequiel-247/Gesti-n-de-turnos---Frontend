import { useServiceTimes } from '../../../public-booking/api/queries'
import { cx } from '../../../../shared/ui/styles'

interface FreeTimesProps {
  serviceId?: number
  date: string
  professionalId?: number
  selected: string
  onChoose: (time: string) => void
}

const chip = 'cursor-pointer rounded-lg border px-2.5 py-1 text-sm font-semibold tabular-nums transition-colors'

/**
 * Atajo con los horarios libres que ve el público ese día. Es solo una ayuda:
 * desde el panel se puede escribir cualquier hora y la API decide (RN-15).
 */
export function FreeTimes({ serviceId, date, professionalId, selected, onChoose }: FreeTimesProps) {
  const times = useServiceTimes(serviceId, date, professionalId)
  const free = times.data?.horarios ?? []
  const message = freeTimesMessage(serviceId, times.isPending, free.length)
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold tracking-wide text-ink-soft uppercase">Libres ese día</span>
      {message ? (
        <span className="text-sm text-ink-soft">{message}</span>
      ) : (
        <div aria-label="Horarios libres" className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto" role="group">
          {free.map((time) => (
            <button
              aria-pressed={time === selected}
              className={cx(
                chip,
                time === selected ? 'border-brand bg-brand text-white' : 'border-line bg-surface hover:border-brand/50',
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

function freeTimesMessage(serviceId: number | undefined, isPending: boolean, count: number): string {
  const states = [
    [serviceId === undefined, 'Elegí un servicio para ver los horarios libres.'],
    [isPending, 'Buscando horarios…'],
    [count === 0, 'No quedan horarios libres. Igual podés escribir una hora.'],
  ] as const
  return states.find(([applies]) => applies)?.[1] ?? ''
}
