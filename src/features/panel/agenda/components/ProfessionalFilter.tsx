import type { AdminProfessional } from '../../../../shared/types/contracts'
import { cx, FILTER_TRACK, filterChip } from '../../../../shared/ui/styles'
import { initials } from '../../../public-booking/model/professionals'

interface ProfessionalFilterProps {
  professionals: Pick<AdminProfessional, 'id' | 'nombre'>[]
  /** Profesional elegido; sin valor, todos. */
  value?: number
  onChange: (professionalId?: number) => void
  /** Ofrece la opción "Todos" (en Horarios se elige siempre uno). */
  includeAll?: boolean
  /** Nombre accesible del grupo. */
  label?: string
}

/** Chips para ver la agenda de todos o de un profesional (RF-28). */
export function ProfessionalFilter({
  professionals,
  value,
  onChange,
  includeAll = true,
  label = 'Filtrar por profesional',
}: ProfessionalFilterProps) {
  const all = includeAll ? [{ id: undefined, nombre: 'Todos' }] : []
  const options = [...all, ...professionals]
  return (
    <div aria-label={label} className={FILTER_TRACK} role="group">
      {options.map((option) => {
        const selected = option.id === value
        return (
          <button
            aria-pressed={selected}
            className={filterChip(selected)}
            key={option.id ?? 'todos'}
            onClick={() => onChange(option.id)}
            type="button"
          >
            {option.id !== undefined && (
              <span
                aria-hidden="true"
                className={cx(
                  'grid size-6 place-items-center rounded-full text-xs',
                  selected ? 'bg-white/20' : 'bg-accent-soft text-accent',
                )}
              >
                {initials(option.nombre)}
              </span>
            )}
            {option.nombre}
          </button>
        )
      })}
    </div>
  )
}
