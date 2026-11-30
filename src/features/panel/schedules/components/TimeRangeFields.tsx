import type { TimeRange } from '../model/schedules'
import { Button } from '../../../../shared/ui/Button'
import { Field } from '../../../../shared/ui/Field'
import { compactInputClasses, cx, inputClasses } from '../../../../shared/ui/styles'

interface TimeRangeFieldsProps {
  value: TimeRange
  onChange: (value: TimeRange) => void
  /** Versión chica, para editar dentro de la columna de un día. */
  compact?: boolean
}

/** Campos "Desde" y "Hasta" de una franja o un descanso. */
export function TimeRangeFields({ value, onChange, compact = false }: TimeRangeFieldsProps) {
  const fields = [
    { key: 'start', label: 'Desde', tour: 'franja-horas' },
    { key: 'end', label: 'Hasta', tour: undefined },
  ] as const
  return (
    <>
      {fields.map(({ key, label, tour }) => (
        <Field key={key} label={label} tour={compact ? undefined : tour}>
          <input
            className={cx(compact ? compactInputClasses : inputClasses, compact && 'w-full')}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })}
            required
            type="time"
            value={value[key]}
          />
        </Field>
      ))}
    </>
  )
}

interface EditorActionsProps {
  isBusy: boolean
  submitLabel: string
  onCancel: () => void
  compact?: boolean
  /** Id del formulario, cuando los botones quedan fuera de él. */
  form?: string
}

/** Cancelar y guardar, deshabilitados mientras se guarda. */
export function EditorActions({ isBusy, submitLabel, onCancel, compact = false, form }: EditorActionsProps) {
  const size = compact ? 'sm' : 'md'
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button disabled={isBusy} onClick={onCancel} size={size} variant="secondary">
        Cancelar
      </Button>
      <Button data-tour="guardar" disabled={isBusy} form={form} size={size} type="submit">
        {isBusy ? 'Guardando…' : submitLabel}
      </Button>
    </div>
  )
}

export const INVALID_RANGE_MESSAGE = 'La hora de fin debe ser posterior al inicio.'
