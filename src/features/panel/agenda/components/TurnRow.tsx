import { CalendarClock, ChevronDown, FileText, Mail, Phone, UserRoundPlus, X } from 'lucide-react'
import { useState } from 'react'
import { turnState } from '../../../../shared/booking/turnState'
import { formatWeekday } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import type { TurnDetails } from '../../../../shared/types/contracts'
import { Badge } from '../../../../shared/ui/Badge'
import { Button, ButtonLink } from '../../../../shared/ui/Button'
import { Tooltip } from '../../../../shared/ui/Tooltip'
import { cx } from '../../../../shared/ui/styles'
import { initials } from '../../../public-booking/model/professionals'
import type { TurnOperations } from '../hooks/useTurnOperations'
import { availableActions, DEPOSIT_TONES, depositStatus, primaryAction } from '../model/turns'

const STATE_BORDERS: Record<string, string> = {
  pendiente: 'border-l-warning',
  confirmado: 'border-l-accent',
  atendido: 'border-l-brand',
  cancelado: 'border-l-line',
}

interface TurnRowProps {
  turn: TurnDetails
  operations: TurnOperations
  /** Muestra el día además de la hora (listas de varios días). */
  showDate?: boolean
  showProfessional?: boolean
}

/** Fila compacta de un turno: lo esencial a la vista, el resto al desplegar. */
export function TurnRow({ turn, operations, showDate = false, showProfessional = true }: TurnRowProps) {
  const [open, setOpen] = useState(false)
  const state = turnState(turn.estado)
  const deposit = depositStatus(turn)
  const main = primaryAction(turn)
  const busy = operations.busyId === turn.id
  const client = turn.cliente
  return (
    <li
      data-tour="turno"
      className={cx(
        'list-none border-b border-l-4 border-line bg-surface transition-colors last:border-b-0 hover:bg-canvas/40',
        STATE_BORDERS[turn.estado] ?? 'border-l-line',
        turn.estado === 'cancelado' && 'opacity-60',
      )}
    >
      <div className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[4.5rem_minmax(0,1.6fr)_minmax(0,1fr)_7.5rem_11.5rem]">
        <div className="flex flex-col leading-tight">
          {showDate && (
            <span className="text-xs font-semibold text-ink-soft uppercase">
              {formatWeekday(turn.fecha)} {turn.fecha.slice(8)}
            </span>
          )}
          <strong className="text-base text-ink">{turn.hora_inicio}</strong>
          <span className="text-xs text-ink-soft">a {turn.hora_fin}</span>
        </div>
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand sm:grid"
          >
            {initials(client ? `${client.nombre} ${client.apellido}` : 'Cliente')}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <strong className="truncate text-sm text-ink">
                {client ? `${client.nombre} ${client.apellido}` : 'Cliente'}
              </strong>
              {client?.reservado_por && <RequestedBy name={client.reservado_por} />}
            </div>
            <span className="truncate text-sm text-ink-soft">
              {turn.servicio.nombre}
              {showProfessional && <> · con {turn.profesional.nombre}</>}
            </span>
          </div>
        </div>
        {/* Una sola vez en el documento: en el celular la grilla la manda a la última fila. */}
        <div className="order-last col-span-3 flex flex-wrap gap-1.5 md:order-none md:col-span-1">
          <Badge tone={state.tone}>{state.label}</Badge>
          <Badge tone={DEPOSIT_TONES[deposit.tone]}>{deposit.label}</Badge>
        </div>
        <div className="hidden text-right md:block">
          <strong className="text-sm tabular-nums">{formatMoney(turn.precio_cobrado)}</strong>
        </div>
        <div className="flex items-center justify-end gap-2">
          {main && (
            <Button
              data-tour="turno-accion"
              disabled={busy}
              onClick={() => operations.run(turn, main.action)}
              size="sm"
            >
              {main.label}
            </Button>
          )}
          <Tooltip label={open ? 'Ocultar detalle' : 'Ver detalle'}>
            <button
              aria-expanded={open}
              data-tour="turno-detalle"
              aria-label={open ? 'Ocultar detalle' : 'Ver detalle'}
              className="grid size-9 cursor-pointer place-items-center rounded-lg border border-line bg-surface text-ink-soft hover:text-brand"
              onClick={() => setOpen((current) => !current)}
              type="button"
            >
              <ChevronDown aria-hidden="true" className={cx('size-4 transition-transform', open && 'rotate-180')} />
            </button>
          </Tooltip>
        </div>
      </div>
      {open && <TurnDetailsPanel busy={busy} operations={operations} turn={turn} />}
    </li>
  )
}

/** Quién pidió el turno cuando no es el cliente: dato clave para confirmar o avisar. */
function RequestedBy({ name }: { name: string }) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#f3d08a] bg-[#fff6e0] px-2 py-0.5 text-xs font-semibold text-[#7a4f00]"
      title="El turno lo pidió otra persona; los datos del cliente son de quien se atiende."
    >
      <UserRoundPlus aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="truncate">Reservó {name}</span>
    </span>
  )
}

interface DetailsProps {
  turn: TurnDetails
  busy: boolean
  operations: TurnOperations
}

/** Contacto del cliente y todas las acciones que el estado permite. */
function TurnDetailsPanel({ turn, busy, operations }: DetailsProps) {
  const allowed = availableActions(turn)
  const client = turn.cliente
  return (
    <div className="flex flex-col gap-3 border-t border-dashed border-line bg-canvas/60 px-4 py-3 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {client?.telefono && (
          <a
            className="flex items-center gap-1.5 text-ink no-underline hover:text-brand"
            href={`tel:${client.telefono}`}
          >
            <Phone aria-hidden="true" className="size-4 text-ink-soft" /> {client.telefono}
          </a>
        )}
        {client?.email && (
          <a
            className="flex items-center gap-1.5 text-ink no-underline hover:text-brand"
            href={`mailto:${client.email}`}
          >
            <Mail aria-hidden="true" className="size-4 text-ink-soft" /> {client.email}
          </a>
        )}
        <span className="text-ink-soft md:hidden">{formatMoney(turn.precio_cobrado)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {allowed.previewReceipt && (
          <Button disabled={busy} onClick={() => operations.previewReceipt(turn)} size="sm" variant="secondary">
            <FileText aria-hidden="true" className="size-4" />
            {operations.loadingReceiptId === turn.id ? 'Abriendo…' : 'Ver comprobante'}
          </Button>
        )}
        {allowed.reviewReceipt && (
          <Button
            disabled={busy}
            onClick={() => operations.run(turn, 'rechazar_comprobante')}
            size="sm"
            variant="danger"
          >
            Rechazar comprobante
          </Button>
        )}
        {allowed.modify && (
          <>
            <ButtonLink size="sm" to={`/panel/turnos/${turn.id}/reprogramar`} variant="secondary">
              <CalendarClock aria-hidden="true" className="size-4" /> Reprogramar
            </ButtonLink>
            <Button disabled={busy} onClick={() => operations.run(turn, 'cancelar')} size="sm" variant="danger">
              <X aria-hidden="true" className="size-4" /> Cancelar
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
