import { CalendarDays, CalendarX2, CircleCheck, FileText, Phone, Scissors, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { businessNowTime, businessToday, formatShortDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import type { TurnDetails } from '../../../../shared/types/contracts'
import { Button, ButtonAnchor } from '../../../../shared/ui/Button'
import { cx } from '../../../../shared/ui/styles'
import { initials } from '../../../public-booking/model/professionals'
import type { TurnOperations } from '../../agenda/hooks/useTurnOperations'
import { availableActions, depositStatus, type DepositTone } from '../../agenda/model/turns'
import { depositUrgency, type Urgency } from '../model/deposits'

interface DepositCardProps {
  turn: TurnDetails
  operations: TurnOperations
  showProfessional: boolean
}

const URGENCY_TONES: Record<Urgency['tone'], string> = {
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
}

/** Franja de la tarjeta según la situación de la seña. */
const BANDS: Record<DepositTone, string> = {
  review: 'from-brand to-[#6d5cf0]',
  validated: 'from-accent to-[#2bb39b]',
  rejected: 'from-danger to-[#f87171]',
  neutral: 'from-[#c2410c] to-[#f59e0b]',
}

/** Una seña: cuánto, de quién, para qué turno y el acceso a su comprobante. */
export function DepositCard({ turn, operations, showProfessional }: DepositCardProps) {
  const client = turn.cliente
  const name = client ? `${client.nombre} ${client.apellido}` : 'Cliente'
  const deposit = depositStatus(turn)
  const urgency = depositUrgency(turn, businessToday(), businessNowTime())
  return (
    <article
      className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-card transition-shadow hover:shadow-raised"
      data-tour="sena"
    >
      <header className={cx('relative overflow-hidden bg-linear-to-br px-5 py-4 text-white', BANDS[deposit.tone])}>
        <span aria-hidden="true" className="absolute -top-10 -right-8 size-28 rounded-full bg-white/10" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-widest text-white/80 uppercase">
              <Wallet aria-hidden="true" className="size-3.5" /> Seña
            </span>
            <span className="text-2xl font-bold tabular-nums">{formatMoney(turn.monto_sena)}</span>
          </div>
          <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold">{deposit.label}</span>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand"
          >
            {initials(name)}
          </span>
          <div className="flex min-w-0 flex-col leading-tight">
            <h3 className="m-0 truncate text-base font-bold">{name}</h3>
            {client && <span className="text-sm text-ink-soft">{client.telefono}</span>}
          </div>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
          <Fact icon={<CalendarDays className="size-4" />}>
            {formatShortDate(turn.fecha)} · {turn.hora_inicio}
            {urgency && (
              <span className={cx('ml-2 rounded-full px-2 py-0.5 text-xs font-bold', URGENCY_TONES[urgency.tone])}>
                {urgency.label}
              </span>
            )}
          </Fact>
          <Fact icon={<Scissors className="size-4" />}>
            {turn.servicio.nombre}
            {showProfessional && <span className="text-ink-soft"> con {turn.profesional.nombre}</span>}
          </Fact>
        </ul>
      </div>
      <footer className="flex items-center justify-between gap-3 border-t border-line bg-canvas/50 px-5 py-3">
        <span className="text-xs text-ink-soft">
          Total <strong className="text-ink tabular-nums">{formatMoney(turn.precio_cobrado)}</strong>
        </span>
        <span className="flex" data-tour="sena-accion">
          <CardAction operations={operations} turn={turn} />
        </span>
      </footer>
    </article>
  )
}

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-canvas text-brand">
        {icon}
      </span>
      <span className="min-w-0 truncate font-medium">{children}</span>
    </li>
  )
}

/**
 * Con comprobante, abrirlo; sin comprobante y sin cobrar, llamar al cliente o
 * cancelar el turno (pide confirmación); si la seña se validó sin archivo,
 * solo se indica.
 */
function CardAction({ turn, operations }: { turn: TurnDetails; operations: TurnOperations }) {
  const states = [
    [turn.comprobante_adjunto, <ReceiptButton key="ver" operations={operations} turn={turn} />],
    [
      !turn.sena_recibida,
      <span className="flex gap-2" key="sin-sena">
        <ButtonAnchor href={`tel:${turn.cliente?.telefono ?? ''}`} size="sm" variant="soft">
          <Phone aria-hidden="true" className="size-4" /> Llamar
        </ButtonAnchor>
        {turn.estado === 'pendiente' && (
          <Button
            disabled={operations.busyId === turn.id}
            onClick={() => void operations.run(turn, 'cancelar')}
            size="sm"
            variant="danger"
          >
            <CalendarX2 aria-hidden="true" className="size-4" /> Cancelar
          </Button>
        )}
      </span>,
    ],
  ] as const
  return (
    states.find(([applies]) => applies)?.[1] ?? (
      <span className="flex items-center gap-1.5 text-xs font-semibold text-accent">
        <CircleCheck aria-hidden="true" className="size-4" /> Cobrada sin comprobante
      </span>
    )
  )
}

function ReceiptButton({ turn, operations }: { turn: TurnDetails; operations: TurnOperations }) {
  const toReview = availableActions(turn).reviewReceipt
  const labels = [
    [operations.loadingReceiptId === turn.id, 'Abriendo…'],
    [toReview, 'Revisar comprobante'],
  ] as const
  const label = labels.find(([applies]) => applies)?.[1] ?? 'Ver comprobante'
  return (
    <Button
      disabled={operations.busyId === turn.id}
      onClick={() => operations.previewReceipt(turn)}
      size="sm"
      variant={toReview ? 'primary' : 'secondary'}
    >
      <FileText aria-hidden="true" className="size-4" />
      {label}
    </Button>
  )
}
