import { Coffee, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { errorMessage } from '../../../../shared/api/errors'
import type { AdminBreak, AdminProfessional, AdminSchedule } from '../../../../shared/types/contracts'
import { Alert } from '../../../../shared/ui/Alert'
import { Button } from '../../../../shared/ui/Button'
import { Tooltip } from '../../../../shared/ui/Tooltip'
import { useConfirm } from '../../../../shared/ui/useConfirm'
import { Drawer } from '../../../../shared/ui/Drawer'
import { Field } from '../../../../shared/ui/Field'
import { inputClasses } from '../../../../shared/ui/styles'
import { useDeleteBreak, useSaveBreak, useSaveSchedule } from '../../api/queries'
import { isValidRange, WEEK_DAYS, type TimeRange } from '../model/schedules'
import { EditorActions, INVALID_RANGE_MESSAGE, TimeRangeFields } from './TimeRangeFields'
import { startTour } from '../../tour/panelTour'
import { useFirstVisitTour } from '../../tour/useFirstVisitTour'

/** La franja que se edita (sin `scheduleId`, una nueva). */
export interface ScheduleTarget {
  scheduleId?: number
  professionalId?: number
  day: number
  range: TimeRange
}

/** El descanso que se edita dentro de una franja (sin `breakId`, uno nuevo). */
interface BreakTarget {
  scheduleId: number
  breakId?: number
  range: TimeRange
}

/**
 * Valida el intervalo antes de enviarlo y muestra el error de la API si falla.
 * Devuelve el envío y el mensaje a mostrar.
 */
function useRangeSubmit(range: TimeRange, send: (onError: (error: unknown) => void) => void, fallback: string) {
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const valid = isValidRange(range)
    setError(valid ? '' : INVALID_RANGE_MESSAGE)
    if (valid) send((failure) => setError(errorMessage(failure, fallback)))
  }
  return { submit, error }
}

interface ScheduleEditorProps {
  target: ScheduleTarget
  /** La franja guardada, al día con la caché: de ahí salen sus descansos. */
  schedule?: AdminSchedule
  /** Con más de uno, se elige de quién es la franja (RN-21). */
  professionals: AdminProfessional[]
  onDelete: (schedule: AdminSchedule) => void
  onClose: () => void
}

/** Panel lateral para agregar o editar una franja y, si ya existe, sus descansos. */
export function ScheduleEditor({ target, schedule, professionals, onDelete, onClose }: ScheduleEditorProps) {
  useFirstVisitTour('editor-franja', 450)
  const formId = useId()
  const [day, setDay] = useState(target.day)
  const [range, setRange] = useState(target.range)
  const [professionalId, setProfessionalId] = useState(target.professionalId)
  const save = useSaveSchedule()
  const { submit, error } = useRangeSubmit(
    range,
    (onError) =>
      save.mutate(
        {
          scheduleId: target.scheduleId,
          input: { profesional: professionalId, dia_semana: day, hora_inicio: range.start, hora_fin: range.end },
        },
        { onSuccess: onClose, onError },
      ),
    'No se pudo guardar la franja.',
  )

  return (
    <Drawer
      description="Las franjas de un mismo profesional y día no pueden superponerse."
      onClose={onClose}
      onHelp={() => startTour('editor-franja')}
      title={schedule ? 'Editar franja' : 'Agregar franja'}
    >
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
        <form className="grid gap-4 sm:grid-cols-2" id={formId} onSubmit={submit}>
          {professionals.length > 1 && (
            <Field className="sm:col-span-2" label="Profesional" tour="franja-profesional">
              <select
                className={inputClasses}
                onChange={(event) => setProfessionalId(Number(event.target.value))}
                value={professionalId}
              >
                {professionals.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field className="sm:col-span-2" label="Día" tour="franja-dia">
            <select className={inputClasses} onChange={(event) => setDay(Number(event.target.value))} value={day}>
              {WEEK_DAYS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <TimeRangeFields onChange={setRange} value={range} />
          {error && (
            <div className="sm:col-span-2">
              <Alert>{error}</Alert>
            </div>
          )}
        </form>
        {schedule ? (
          <BreaksSection schedule={schedule} />
        ) : (
          <p className="m-0 rounded-xl bg-canvas px-4 py-3 text-sm text-ink-soft" data-tour="franja-descansos">
            Después de guardar la franja vas a poder agregarle descansos.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/50 px-6 py-4">
        {schedule ? (
          <Button disabled={save.isPending} onClick={() => onDelete(schedule)} variant="danger">
            <Trash2 aria-hidden="true" className="size-4" /> Eliminar franja
          </Button>
        ) : (
          <span />
        )}
        <EditorActions form={formId} isBusy={save.isPending} onCancel={onClose} submitLabel="Guardar horario" />
      </div>
    </Drawer>
  )
}

/** Descansos de la franja: se agregan, editan y quitan sin cerrar el panel. */
function BreaksSection({ schedule }: { schedule: AdminSchedule }) {
  const [editing, setEditing] = useState<BreakTarget | null>(null)
  const remove = useDeleteBreak()
  const confirm = useConfirm()
  const close = () => setEditing(null)

  async function confirmRemove(rest: AdminBreak) {
    const confirmed = await confirm({
      title: '¿Quitar este descanso?',
      message: `De ${rest.hora_inicio} a ${rest.hora_fin}. Ese horario vuelve a quedar disponible para reservas.`,
      confirmLabel: 'Sí, quitar',
      tone: 'danger',
    })
    if (confirmed) remove.mutate(rest)
  }

  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5" data-tour="franja-descansos">
      <div>
        <h3 className="m-0 text-base font-bold">Descansos</h3>
        <p className="m-0 text-sm text-ink-soft">En estos horarios no se pueden reservar turnos.</p>
      </div>
      {schedule.descansos.length === 0 && <p className="m-0 text-sm text-ink-soft">Sin descansos</p>}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {schedule.descansos.map((rest) =>
          editing?.breakId === rest.id ? (
            <li key={rest.id}>
              <BreakEditor onClose={close} target={editing} />
            </li>
          ) : (
            <BreakItem
              key={rest.id}
              onEdit={() =>
                setEditing({
                  scheduleId: schedule.id,
                  breakId: rest.id,
                  range: { start: rest.hora_inicio, end: rest.hora_fin },
                })
              }
              onRemove={() => confirmRemove(rest)}
              rest={rest}
            />
          ),
        )}
      </ul>
      {remove.error && <Alert>{errorMessage(remove.error, 'No se pudo quitar el descanso.')}</Alert>}
      {editing && editing.breakId === undefined ? (
        <BreakEditor onClose={close} target={editing} />
      ) : (
        <Button
          className="self-start"
          onClick={() => setEditing({ scheduleId: schedule.id, range: { start: '', end: '' } })}
          size="sm"
          variant="soft"
        >
          <Plus aria-hidden="true" className="size-4" /> Agregar descanso
        </Button>
      )}
    </section>
  )
}

interface BreakItemProps {
  rest: AdminBreak
  onEdit: () => void
  onRemove: () => void
}

function BreakItem({ rest, onEdit, onRemove }: BreakItemProps) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-[#f3d08a] bg-[#fff6e0] px-3.5 py-2.5">
      <span className="flex items-center gap-2 text-sm font-semibold text-[#7a4f00]">
        <Coffee aria-hidden="true" className="size-4" />
        {rest.hora_inicio}–{rest.hora_fin}
      </span>
      <div className="flex gap-1">
        <Tooltip label="Editar descanso" side="top">
          <Button aria-label="Editar descanso" onClick={onEdit} size="sm" variant="quiet">
            <Pencil aria-hidden="true" className="size-4" />
          </Button>
        </Tooltip>
        <Tooltip label="Quitar descanso" side="top">
          <Button aria-label="Quitar descanso" onClick={onRemove} size="sm" variant="quiet">
            <X aria-hidden="true" className="size-4" />
          </Button>
        </Tooltip>
      </div>
    </li>
  )
}

/** Formulario en línea para agregar o editar un descanso de la franja. */
function BreakEditor({ target, onClose }: { target: BreakTarget; onClose: () => void }) {
  const [range, setRange] = useState(target.range)
  const save = useSaveBreak()
  const { submit, error } = useRangeSubmit(
    range,
    (onError) =>
      save.mutate(
        {
          scheduleId: target.scheduleId,
          breakId: target.breakId,
          input: { hora_inicio: range.start, hora_fin: range.end },
        },
        { onSuccess: onClose, onError },
      ),
    'No se pudo guardar el descanso.',
  )

  return (
    <form className="flex flex-col gap-3 rounded-xl border border-brand/30 bg-brand-soft/40 p-3.5" onSubmit={submit}>
      <div className="grid grid-cols-2 gap-3">
        <TimeRangeFields compact onChange={setRange} value={range} />
      </div>
      {error && <Alert>{error}</Alert>}
      <EditorActions
        compact
        isBusy={save.isPending}
        onCancel={onClose}
        submitLabel={target.breakId === undefined ? 'Agregar descanso' : 'Guardar descanso'}
      />
    </form>
  )
}
