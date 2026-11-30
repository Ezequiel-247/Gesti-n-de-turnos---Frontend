import { Pencil, Search, Trash2, UserX } from 'lucide-react'
import { createElement, useState } from 'react'
import { errorMessage } from '../../../../shared/api/errors'
import { formatMoney } from '../../../../shared/format/money'
import type { PublicService } from '../../../../shared/types/contracts'
import { Alert } from '../../../../shared/ui/Alert'
import { Button, ButtonLink } from '../../../../shared/ui/Button'
import { Tooltip } from '../../../../shared/ui/Tooltip'
import { useConfirm } from '../../../../shared/ui/useConfirm'
import { EmptyState } from '../../../../shared/ui/EmptyState'
import { compactInputClasses, cx, FILTER_TRACK, filterChip, filterCount } from '../../../../shared/ui/styles'
import { serviceIcon } from '../../../public-booking/model/serviceIcon'
import { useDeleteService, usePanelProfessionals, usePanelSchedules, useToggleService } from '../../api/queries'
import { unstaffedServices } from '../model/serviceStaff'
import { countByFilter, filterServices, SERVICE_FILTERS, type ServiceFilter } from '../model/catalog'

interface ServiceCatalogProps {
  services: PublicService[]
  isLoading: boolean
  loadError: unknown
  onRetry: () => void
  onCreate: () => void
  onEdit: (service: PublicService) => void
}

const DELETE_WARNING =
  'Esta acción no se puede deshacer. Si el servicio tiene turnos asociados, no se podrá eliminar; en ese caso, desactivalo.'

/** Catálogo en tabla compacta, con búsqueda, filtros y acciones por servicio. */
export function ServiceCatalog(props: ServiceCatalogProps) {
  const { services } = props
  const [filter, setFilter] = useState<ServiceFilter>('todos')
  const [search, setSearch] = useState('')
  const toggle = useToggleService()
  const remove = useDeleteService()
  const confirm = useConfirm()
  const professionals = usePanelProfessionals().data ?? []
  const schedules = usePanelSchedules().data
  const unstaffed = schedules ? unstaffedServices(services, professionals, schedules) : []
  const visible = filterServices(services, filter, search)
  const counts = countByFilter(services)
  const busyId = [toggle, remove].find((mutation) => mutation.isPending)?.variables?.id
  const actionError = toggle.error ?? remove.error

  async function confirmDelete(service: PublicService) {
    const confirmed = await confirm({
      title: `¿Eliminar "${service.nombre}"?`,
      message: DELETE_WARNING,
      confirmLabel: 'Sí, eliminar',
      tone: 'danger',
    })
    if (confirmed) {
      toggle.reset()
      remove.mutate(service)
    }
  }

  function toggleActive(service: PublicService) {
    remove.reset()
    toggle.mutate(service)
  }

  return (
    <section aria-label="Catálogo" className="flex flex-col gap-3">
      <div
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card"
        data-tour="servicios-filtros"
      >
        <div aria-label="Filtrar catálogo" className={FILTER_TRACK} role="group">
          {SERVICE_FILTERS.map((option) => (
            <button
              aria-pressed={filter === option.value}
              className={filterChip(filter === option.value)}
              key={option.value}
              onClick={() => setFilter(option.value)}
              type="button"
            >
              {option.label}
              <span className={filterCount(filter === option.value)}>{counts[option.value]}</span>
            </button>
          ))}
        </div>
        <label className="relative xl:ml-auto">
          <span className="sr-only">Buscar servicio</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft"
          />
          <input
            className={cx(compactInputClasses, 'w-64 pl-9')}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre"
            type="search"
            value={search}
          />
        </label>
      </div>
      {Boolean(props.loadError) && (
        <Alert>{errorMessage(props.loadError, 'No se pudieron cargar los servicios.')}</Alert>
      )}
      {Boolean(actionError) && <Alert>{errorMessage(actionError, 'No se pudo actualizar el servicio.')}</Alert>}
      {unstaffed.length > 0 && <UnstaffedNotice services={unstaffed} />}
      <CatalogBody
        {...props}
        busyId={busyId}
        unstaffedIds={unstaffed.map((service) => service.id)}
        hasServices={services.length > 0}
        onDelete={confirmDelete}
        onToggleActive={toggleActive}
        visible={visible}
      />
    </section>
  )
}

/** Aviso con los servicios visibles que nadie hace y el atajo para asignarlos. */
function UnstaffedNotice({ services }: { services: PublicService[] }) {
  const names = services.map((service) => service.nombre).join(', ')
  const subject =
    services.length === 1
      ? `"${names}" está visible pero ningún profesional con horarios lo hace`
      : `${services.length} servicios están visibles pero ningún profesional con horarios los hace (${names})`
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-warning/20 bg-warning-soft px-4 py-3 text-sm text-warning">
      <UserX aria-hidden="true" className="size-5 shrink-0" />
      <p className="m-0 min-w-0 flex-1">
        <strong>{subject}.</strong> Los clientes no lo pueden reservar hasta que lo asignes: editá el servicio o el
        profesional.
      </p>
      <ButtonLink size="sm" to="/panel/profesionales" variant="secondary">
        Ir a Profesionales
      </ButtonLink>
    </div>
  )
}

interface CatalogBodyProps extends ServiceCatalogProps {
  visible: PublicService[]
  hasServices: boolean
  /** Visibles que nadie hace: el público no los puede reservar. */
  unstaffedIds: number[]
  busyId?: number
  onDelete: (service: PublicService) => void
  onToggleActive: (service: PublicService) => void
}

/** Tabla de servicios, o el estado que corresponda si no hay ninguno. */
function CatalogBody(props: CatalogBodyProps) {
  const states = [
    [
      props.isLoading,
      <EmptyState busy key="cargando">
        Cargando catálogo…
      </EmptyState>,
    ],
    [
      Boolean(props.loadError),
      <EmptyState
        action={
          <Button onClick={props.onRetry} size="sm" variant="secondary">
            Reintentar
          </Button>
        }
        key="error"
        title="No se pudo consultar el catálogo"
      >
        Revisá la conexión e intentá de nuevo.
      </EmptyState>,
    ],
    [
      props.visible.length === 0,
      <EmptyState
        action={
          !props.hasServices && (
            <Button onClick={props.onCreate} size="sm">
              Crear servicio
            </Button>
          )
        }
        key="vacio"
        title={props.hasServices ? 'No hay servicios para este filtro' : 'Todavía no hay servicios'}
      >
        {props.hasServices
          ? 'Probá con otro filtro o cambiá el texto de búsqueda.'
          : 'Creá tu primer servicio para que aparezca en las reservas.'}
      </EmptyState>,
    ],
  ] as const
  const state = states.find(([applies]) => applies)
  return state ? state[1] : <ServicesTable {...props} />
}

const COLUMNS = 'md:grid-cols-[minmax(0,2fr)_6rem_8rem_minmax(0,1.6fr)_8rem_5.5rem]'

function ServicesTable({ visible, busyId, unstaffedIds, onEdit, onDelete, onToggleActive }: CatalogBodyProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div
        className={cx(
          'hidden gap-4 border-b border-line bg-canvas/60 px-4 py-2.5 text-xs font-semibold tracking-wide text-ink-soft uppercase md:grid',
          COLUMNS,
        )}
      >
        <span>Servicio</span>
        <span>Duración</span>
        <span>Precio</span>
        <span>Seña</span>
        <span>Visible</span>
        <span className="text-right">Acciones</span>
      </div>
      <ul className="m-0 p-0">
        {visible.map((service) => (
          <ServiceRow
            busy={busyId === service.id}
            key={service.id}
            onDelete={() => onDelete(service)}
            onEdit={() => onEdit(service)}
            onToggleActive={() => onToggleActive(service)}
            service={service}
            unstaffed={unstaffedIds.includes(service.id)}
          />
        ))}
      </ul>
    </div>
  )
}

const DEPOSIT_STYLES = {
  sin_sena: 'bg-canvas text-ink-soft',
  opcional: 'bg-brand-soft text-brand',
  obligatoria: 'bg-warning-soft text-warning',
}

interface ServiceRowProps {
  service: PublicService
  busy: boolean
  unstaffed: boolean
  onEdit: () => void
  onDelete: () => void
  onToggleActive: () => void
}

function ServiceRow({ service, busy, unstaffed, onEdit, onDelete, onToggleActive }: ServiceRowProps) {
  const withDeposit = service.modalidad_sena !== 'sin_sena'
  return (
    <li
      data-tour="servicio"
      className={cx(
        'grid list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 last:border-b-0',
        COLUMNS,
        !service.activo && 'bg-canvas/40',
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cx(
            'grid size-10 shrink-0 place-items-center rounded-xl',
            service.activo ? 'bg-brand-soft text-brand' : 'bg-canvas text-ink-soft',
          )}
        >
          {createElement(serviceIcon(service.nombre), { className: 'size-5' })}
        </span>
        <span className="flex min-w-0 flex-col items-start gap-1">
          <strong className={cx('max-w-full truncate', !service.activo && 'text-ink-soft')}>{service.nombre}</strong>
          {unstaffed && (
            <span
              className="flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning"
              title="Ningún profesional activo y con horarios lo hace: no se puede reservar."
            >
              <UserX aria-hidden="true" className="size-3.5" /> Sin profesional
            </span>
          )}
        </span>
      </div>
      <span className="order-3 text-sm text-ink-soft md:order-none md:text-ink">{service.duracion_minutos} min</span>
      <strong className="order-4 text-sm md:order-none">{formatMoney(service.precio)}</strong>
      <span
        className={cx(
          'order-5 w-fit rounded-full px-2.5 py-1 text-xs font-semibold md:order-none',
          DEPOSIT_STYLES[service.modalidad_sena],
        )}
      >
        {service.modalidad_sena_label}
        {withDeposit && ` · ${formatMoney(service.monto_sena)}`}
      </span>
      <div className="order-6 md:order-none" data-tour="servicio-visible">
        <PublicationSwitch busy={busy} onToggle={onToggleActive} service={service} />
      </div>
      <div className="flex justify-end gap-1" data-tour="servicio-acciones">
        <Tooltip label="Editar servicio" side="top">
          <Button aria-label={`Editar ${service.nombre}`} disabled={busy} onClick={onEdit} size="sm" variant="quiet">
            <Pencil aria-hidden="true" className="size-4" />
          </Button>
        </Tooltip>
        <Tooltip label="Eliminar servicio" side="top">
          <Button
            aria-label={`Eliminar ${service.nombre}`}
            disabled={busy}
            onClick={onDelete}
            size="sm"
            variant="quiet"
          >
            <Trash2 aria-hidden="true" className="size-4 text-danger" />
          </Button>
        </Tooltip>
      </div>
    </li>
  )
}

interface PublicationSwitchProps {
  service: PublicService
  busy: boolean
  onToggle: () => void
}

/** Interruptor de visibilidad en la reserva pública. */
function PublicationSwitch({ service, busy, onToggle }: PublicationSwitchProps) {
  const action = service.activo ? 'Ocultar' : 'Publicar'
  return (
    <button
      aria-busy={busy}
      aria-checked={service.activo}
      aria-label={`${action} ${service.nombre}`}
      className="flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-sm text-ink-soft disabled:cursor-not-allowed"
      disabled={busy}
      onClick={onToggle}
      role="switch"
      type="button"
    >
      <span
        className={cx('relative h-6 w-11 rounded-full transition-colors', service.activo ? 'bg-accent' : 'bg-line')}
      >
        <span
          className={cx(
            'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
            service.activo ? 'left-5.5' : 'left-0.5',
          )}
        />
      </span>
      {service.activo ? 'Visible' : 'Oculto'}
    </button>
  )
}
