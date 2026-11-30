import { CalendarDays, CalendarX2, Check, Clock, Pencil, Plus, Power, Trash2, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../../shared/api/errors'
import type { AdminProfessional, AdminSchedule, PublicService } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Badge } from '../../../shared/ui/Badge'
import { Button, ButtonLink } from '../../../shared/ui/Button'
import { Tooltip } from '../../../shared/ui/Tooltip'
import { useConfirm } from '../../../shared/ui/useConfirm'
import { Drawer, DrawerForm } from '../../../shared/ui/Drawer'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { Field } from '../../../shared/ui/Field'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { BAND_TONES, cx, MUTED_BAND_TONE } from '../../../shared/ui/styles'
import { TextInput } from '../../../shared/ui/TextInput'
import { initials } from '../../public-booking/model/professionals'
import {
  useDeleteProfessional,
  usePanelProfessionals,
  usePanelSchedules,
  usePanelServices,
  useSaveProfessional,
} from '../api/queries'
import { professionalWeek, WEEK_DAYS } from '../schedules/model/schedules'
import { startTour } from '../tour/panelTour'
import { useFirstVisitTour } from '../tour/useFirstVisitTour'

type EditorState = { open: false } | { open: true; professional?: AdminProfessional }

/** Equipo del negocio: quiénes atienden y qué servicios hace cada uno (RF-24, RF-25). */
export function ProfessionalsPage() {
  const professionalsQuery = usePanelProfessionals()
  const services = usePanelServices().data?.servicios ?? []
  const schedules = usePanelSchedules().data
  const save = useSaveProfessional()
  const remove = useDeleteProfessional()
  const confirm = useConfirm()
  const [editor, setEditor] = useState<EditorState>({ open: false })
  const professionals = professionalsQuery.data ?? []
  const actionError = save.error ?? remove.error

  function toggleActive(professional: AdminProfessional) {
    remove.reset()
    save.mutate({ professionalId: professional.id, input: { esta_activo: !professional.activo } })
  }

  async function confirmDelete(professional: AdminProfessional) {
    const confirmed = await confirm({
      title: `¿Eliminar a ${professional.nombre}?`,
      message: 'Si ya tiene turnos no se puede: en ese caso, desactivalo.',
      confirmLabel: 'Sí, eliminar',
      tone: 'danger',
    })
    if (confirmed) {
      save.reset()
      remove.mutate(professional)
    }
  }

  return (
    <>
      <PageHeader
        actions={
          <Button data-tour="nuevo-profesional" onClick={() => setEditor({ open: true })}>
            <Plus aria-hidden="true" className="size-4" /> Nuevo profesional
          </Button>
        }
        description="Quiénes atienden y qué servicios hace cada uno. Cada profesional tiene su propia agenda."
        eyebrow="Equipo"
        title="Profesionales"
      />
      {editor.open && (
        <ProfessionalEditor
          key={editor.professional?.id ?? 'nuevo'}
          onClose={() => setEditor({ open: false })}
          professional={editor.professional}
          services={services}
        />
      )}
      {Boolean(actionError) && <Alert>{errorMessage(actionError, 'No se pudo actualizar el profesional.')}</Alert>}
      {professionalsQuery.isPending ? (
        <EmptyState busy>Cargando el equipo…</EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {professionals.map((professional, position) => (
            <ProfessionalCard
              position={position}
              schedules={schedules}
              busy={save.isPending || remove.isPending}
              key={professional.id}
              onDelete={() => confirmDelete(professional)}
              onEdit={() => setEditor({ open: true, professional })}
              onToggle={() => toggleActive(professional)}
              professional={professional}
              services={services}
            />
          ))}
        </div>
      )}
    </>
  )
}

/** Colores de cada tarjeta, en orden, para distinguir al equipo de un vistazo. */

interface ProfessionalCardProps {
  professional: AdminProfessional
  position: number
  services: PublicService[]
  /** Sin definir mientras cargan. */
  schedules?: AdminSchedule[]
  busy: boolean
  onEdit: () => void
  onToggle: () => void
  onDelete: () => void
}

function ProfessionalCard(props: ProfessionalCardProps) {
  const { professional, position, services } = props
  const tone = professional.activo ? BAND_TONES[position % BAND_TONES.length] : MUTED_BAND_TONE
  const names = services
    .filter((service) => professional.servicios.includes(service.id))
    .map((service) => service.nombre)
  return (
    <article
      className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-shadow hover:shadow-raised"
      data-tour="profesional"
    >
      <div aria-hidden="true" className={cx('relative h-20 overflow-hidden bg-linear-to-br', tone.band)}>
        <span className="absolute -top-6 -right-6 size-24 rounded-full bg-white/15" />
        <span className="absolute top-8 right-20 size-10 rounded-full bg-white/10" />
      </div>
      <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
        <div className="-mt-9 flex items-end justify-between gap-3">
          <span
            aria-hidden="true"
            className={cx(
              'relative z-10 grid size-18 shrink-0 place-items-center rounded-2xl border-4 border-surface bg-surface text-2xl font-bold shadow-card',
              tone.avatar,
            )}
          >
            {initials(professional.nombre)}
          </span>
          <Badge tone={professional.activo ? 'success' : 'neutral'}>
            <span
              aria-hidden="true"
              className={cx('size-2 rounded-full', professional.activo ? 'bg-accent' : 'bg-ink-soft')}
            />
            {professional.activo ? 'Recibe reservas' : 'Inactivo'}
          </Badge>
        </div>
        <div className="flex flex-col gap-0.5">
          <strong className="truncate text-xl">{professional.nombre}</strong>
          <span className="text-sm text-ink-soft">
            {names.length} {names.length === 1 ? 'servicio' : 'servicios'}
          </span>
        </div>
        <WorkWeek professional={professional} schedules={props.schedules} />
        <ServiceChips names={names} />
        <CardActions {...props} />
      </div>
    </article>
  )
}

/**
 * Los siete días, con los que atiende resaltados, y su horario más amplio.
 * Activo y sin ninguna franja, avisa: el público no lo ve.
 */
function WorkWeek({ schedules, professional }: { schedules?: AdminSchedule[]; professional: AdminProfessional }) {
  const week = professionalWeek(schedules ?? [], professional.id)
  const unscheduled = schedules !== undefined && professional.activo && week.days.size === 0
  return unscheduled ? (
    <div
      className="flex flex-col gap-2 rounded-xl border border-warning/25 bg-warning-soft p-3 text-warning"
      data-tour="profesional-semana"
    >
      <span className="flex items-center gap-1.5 text-sm font-bold">
        <CalendarX2 aria-hidden="true" className="size-4" /> Sin horarios
      </span>
      <span className="text-xs">
        Los clientes no pueden reservar con {professional.nombre} hasta que cargues sus franjas.
      </span>
      <ButtonLink
        className="self-start"
        size="sm"
        to={`/panel/horarios?profesional=${professional.id}`}
        variant="secondary"
      >
        Cargar horarios
      </ButtonLink>
    </div>
  ) : (
    <div className="flex flex-col gap-2 rounded-xl bg-canvas/70 p-3" data-tour="profesional-semana">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink-soft">
        <span className="flex items-center gap-1.5">
          <CalendarDays aria-hidden="true" className="size-4" /> Semana
        </span>
        <span className="flex items-center gap-1.5">
          <Clock aria-hidden="true" className="size-4" />
          {week.from ? `${week.from} – ${week.to}` : 'Sin horarios'}
        </span>
      </div>
      <ul aria-label="Días que atiende" className="m-0 grid list-none grid-cols-7 gap-1 p-0">
        {WEEK_DAYS.map((day) => {
          const works = week.days.has(day.value)
          return (
            <li
              aria-label={`${day.label}: ${works ? 'atiende' : 'no atiende'}`}
              className={cx(
                'grid h-8 place-items-center rounded-lg text-xs font-bold',
                works ? 'bg-brand text-white' : 'bg-surface text-ink-soft/60',
              )}
              key={day.value}
            >
              {day.label[0]}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ServiceChips({ names }: { names: string[] }) {
  return names.length ? (
    <div className="flex flex-wrap gap-1.5">
      {names.map((name) => (
        <span
          className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand"
          key={name}
        >
          <Check aria-hidden="true" className="size-3" />
          {name}
        </span>
      ))}
    </div>
  ) : (
    <span className="text-sm text-ink-soft">Sin servicios asignados.</span>
  )
}

function CardActions({ professional, busy, onEdit, onToggle, onDelete }: ProfessionalCardProps) {
  return (
    <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-4" data-tour="profesional-acciones">
      <Button disabled={busy} onClick={onEdit} size="sm" variant="secondary">
        <Pencil aria-hidden="true" className="size-4" /> Editar
      </Button>
      <Button disabled={busy} onClick={onToggle} size="sm" variant="soft">
        <Power aria-hidden="true" className="size-4" />
        {professional.activo ? 'Desactivar' : 'Activar'}
      </Button>
      <Tooltip className="ml-auto" label="Eliminar profesional" side="top">
        <Button
          aria-label={`Eliminar a ${professional.nombre}`}
          disabled={busy}
          onClick={onDelete}
          size="sm"
          variant="danger"
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      </Tooltip>
    </div>
  )
}

interface EditorProps {
  professional?: AdminProfessional
  services: PublicService[]
  onClose: () => void
}

/** Alta o edición: nombre, si recibe reservas y qué servicios hace. */
function ProfessionalEditor({ professional, services, onClose }: EditorProps) {
  useFirstVisitTour('editor-profesional', 450)
  const [name, setName] = useState(professional?.nombre ?? '')
  const [active, setActive] = useState(professional?.activo ?? true)
  const [chosen, setChosen] = useState<number[]>(professional?.servicios ?? [])
  const save = useSaveProfessional()

  function toggleService(id: number) {
    setChosen((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    save.mutate(
      { professionalId: professional?.id, input: { nombre: name.trim(), esta_activo: active, servicios: chosen } },
      { onSuccess: onClose },
    )
  }

  return (
    <Drawer
      description="Cada profesional tiene su propia agenda y sus propios horarios."
      onClose={onClose}
      onHelp={() => startTour('editor-profesional')}
      title={professional ? `Editar a ${professional.nombre}` : 'Nuevo profesional'}
    >
      <DrawerForm
        footer={
          <>
            <Button disabled={save.isPending} onClick={onClose} variant="secondary">
              Cancelar
            </Button>
            <Button data-tour="guardar" disabled={save.isPending} type="submit">
              {save.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        <div className="flex flex-col gap-4">
          <Field label="Nombre visible para los clientes" tour="profesional-nombre">
            <TextInput
              icon={UserRound}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Lucía"
              required
              value={name}
            />
          </Field>
          <label
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-field px-3.5 text-sm"
            data-tour="profesional-activo"
          >
            <input
              checked={active}
              className="size-5 accent-brand"
              onChange={(event) => setActive(event.target.checked)}
              type="checkbox"
            />
            Recibe reservas nuevas
          </label>
        </div>
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" data-tour="profesional-servicios">
          <legend className="mb-2 text-sm font-semibold">Servicios que hace</legend>
          <div className="flex flex-col gap-2">
            {services.map((service) => (
              <label
                className={cx(
                  'flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold',
                  chosen.includes(service.id) ? 'border-brand bg-brand-soft text-brand' : 'border-line text-ink',
                )}
                key={service.id}
              >
                <input
                  checked={chosen.includes(service.id)}
                  className="size-4 accent-brand"
                  onChange={() => toggleService(service.id)}
                  type="checkbox"
                />
                {service.nombre}
              </label>
            ))}
          </div>
          <small className="text-xs text-ink-soft">
            Si el negocio tiene un solo profesional activo, atiende todos los servicios aunque no estén marcados.
          </small>
        </fieldset>
        {save.error && <Alert>{errorMessage(save.error, 'No se pudo guardar.')}</Alert>}
      </DrawerForm>
    </Drawer>
  )
}
