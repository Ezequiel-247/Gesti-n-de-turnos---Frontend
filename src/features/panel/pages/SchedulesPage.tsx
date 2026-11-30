import { useIsMutating } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { errorMessage } from '../../../shared/api/errors'
import type { AdminProfessional, AdminSchedule } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { useConfirm } from '../../../shared/ui/useConfirm'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { ProfessionalFilter } from '../agenda/components/ProfessionalFilter'
import { scheduleMutationKey, useDeleteSchedule, usePanelProfessionals, usePanelSchedules } from '../api/queries'
import { ScheduleEditor, type ScheduleTarget } from '../schedules/components/ScheduleEditors'
import { WeekTimeline } from '../schedules/components/WeekTimeline'
import { dayLabel, formatHours, openMinutes, weekSummary } from '../schedules/model/schedules'

const NEW_SCHEDULE_RANGE = { start: '09:00', end: '17:00' }

/** Franjas de atención y descansos de cada día, por profesional (RF-12, CU-05). */
export function SchedulesPage() {
  const schedulesQuery = usePanelSchedules()
  const allSchedules = schedulesQuery.data ?? []
  const professionals = usePanelProfessionals().data ?? []
  const [params] = useSearchParams()
  const [chosenId, setChosenId] = useState(() => Number(params.get('profesional')) || undefined)
  const professionalId = chosenId ?? defaultProfessional(professionals)
  const schedules = ownedBy(allSchedules, professionalId)
  const [editor, setEditor] = useState<ScheduleTarget | null>(null)
  const isBusy = useIsMutating({ mutationKey: scheduleMutationKey }) > 0
  const deleteSchedule = useDeleteSchedule()
  const confirm = useConfirm()
  const close = () => setEditor(null)

  async function confirmDelete(schedule: AdminSchedule) {
    const confirmed = await confirm({
      title: `¿Eliminar la franja del ${dayLabel(schedule.dia_semana).toLowerCase()}?`,
      message: `De ${schedule.hora_inicio} a ${schedule.hora_fin}. También se eliminan sus descansos.`,
      confirmLabel: 'Sí, eliminar',
      tone: 'danger',
    })
    if (confirmed) deleteSchedule.mutate(schedule, { onSuccess: close })
  }

  function openSchedule(schedule: AdminSchedule) {
    setEditor({
      scheduleId: schedule.id,
      professionalId: schedule.profesional_id,
      day: schedule.dia_semana,
      range: { start: schedule.hora_inicio, end: schedule.hora_fin },
    })
  }

  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        actions={
          <Button
            data-tour="agregar-franja"
            disabled={isBusy}
            onClick={() => setEditor({ professionalId, day: 1, range: NEW_SCHEDULE_RANGE })}
          >
            <Plus aria-hidden="true" className="size-4" /> Agregar franja
          </Button>
        }
        description="Tocá una franja para cambiar sus horas o sus descansos. Los clientes solo ven horarios dentro de estas franjas."
        eyebrow="Configuración"
        title="Horarios"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        {professionals.length > 1 ? (
          <div data-tour="horarios-profesional">
            <ProfessionalFilter
              includeAll={false}
              onChange={setChosenId}
              professionals={professionals}
              value={professionalId}
            />
          </div>
        ) : (
          <span />
        )}
        <WeekSummary schedules={schedules} />
      </div>
      {Boolean(deleteSchedule.error) && <Alert>{errorMessage(deleteSchedule.error, 'No se pudo eliminar.')}</Alert>}
      {editor && (
        <ScheduleEditor
          key={editor.scheduleId ?? `nuevo-${editor.day}`}
          onClose={close}
          onDelete={confirmDelete}
          professionals={professionals}
          schedule={allSchedules.find((schedule) => schedule.id === editor.scheduleId)}
          target={editor}
        />
      )}
      <WeekBody
        isBusy={isBusy}
        onAdd={(day) => setEditor({ professionalId, day, range: NEW_SCHEDULE_RANGE })}
        onOpen={openSchedule}
        query={schedulesQuery}
        schedules={schedules}
      />
    </section>
  )
}

/** El primer profesional activo (o el primero) cuando todavía no se eligió ninguno. */
function defaultProfessional(professionals: AdminProfessional[]): number | undefined {
  return (professionals.find((item) => item.activo) ?? professionals[0])?.id
}

/** Las franjas del profesional; sin profesional elegido, todas. */
function ownedBy(schedules: AdminSchedule[], professionalId?: number): AdminSchedule[] {
  return professionalId === undefined
    ? schedules
    : schedules.filter((schedule) => schedule.profesional_id === professionalId)
}

/** Totales de la semana en chips. */
function WeekSummary({ schedules }: { schedules: AdminSchedule[] }) {
  const summary = weekSummary(schedules)
  const chips = [
    `Atiende ${summary.openDays} de 7 días`,
    `${formatHours(openMinutes(schedules))} por semana`,
    `${summary.breaks} ${summary.breaks === 1 ? 'descanso' : 'descansos'}`,
  ]
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0" data-tour="horarios-resumen">
      {chips.map((chip) => (
        <li
          className="rounded-full border border-line bg-surface px-3 py-1 text-sm font-semibold text-ink-soft"
          key={chip}
        >
          {chip}
        </li>
      ))}
    </ul>
  )
}

interface WeekBodyProps {
  query: ReturnType<typeof usePanelSchedules>
  schedules: AdminSchedule[]
  isBusy: boolean
  onAdd: (day: number) => void
  onOpen: (schedule: AdminSchedule) => void
}

/** La semana completa, o el estado de carga o error. */
function WeekBody({ query, ...timeline }: WeekBodyProps) {
  const states = [
    [
      query.isPending,
      <EmptyState busy key="cargando">
        Cargando horarios…
      </EmptyState>,
    ],
    [
      Boolean(query.error),
      <EmptyState
        action={
          <Button onClick={() => void query.refetch()} variant="secondary">
            Reintentar
          </Button>
        }
        key="error"
        title="No se pudieron cargar los horarios"
      >
        {errorMessage(query.error, 'No se pudieron cargar los horarios.')}
      </EmptyState>,
    ],
  ] as const
  const state = states.find(([applies]) => applies)
  return state ? state[1] : <WeekTimeline {...timeline} />
}
