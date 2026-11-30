import { addDays } from '../../../../shared/format/dates'
import type { TurnDetails } from '../../../../shared/types/contracts'
import { availableActions, byDateAndTime } from '../../agenda/model/turns'

/** Días hacia atrás y hacia adelante en los que se buscan señas. */
export const DEPOSIT_RANGE = { pastDays: 30, futureDays: 60 }

export type DepositTabId = 'review' | 'missing' | 'validated' | 'rejected'

export interface DepositTab {
  id: DepositTabId
  label: string
  applies: (turn: TurnDetails) => boolean
  empty: string
}

function hasDeposit(turn: TurnDetails): boolean {
  return Number(turn.monto_sena) > 0
}

/** Turno pendiente con seña cuyo cliente todavía no mandó comprobante. */
function awaitsReceipt(turn: TurnDetails): boolean {
  const stillOpen = turn.estado === 'pendiente' && !turn.sena_recibida
  return hasDeposit(turn) && stillOpen && !turn.comprobante_adjunto && turn.estado_comprobante !== 'rechazado'
}

export const DEPOSIT_TABS: DepositTab[] = [
  {
    id: 'review',
    label: 'Por validar',
    applies: (turn) => availableActions(turn).reviewReceipt,
    empty: 'No hay comprobantes esperando revisión. ¡Todo al día!',
  },
  {
    id: 'missing',
    label: 'Sin comprobante',
    applies: awaitsReceipt,
    empty: 'Ningún turno con seña está esperando el comprobante.',
  },
  {
    id: 'validated',
    label: 'Validadas',
    applies: (turn) => hasDeposit(turn) && turn.sena_recibida,
    empty: 'No hay señas validadas en este período.',
  },
  {
    id: 'rejected',
    label: 'Rechazadas',
    applies: (turn) => turn.estado_comprobante === 'rechazado' && !turn.sena_recibida,
    empty: 'No hay comprobantes rechazados.',
  },
]

export interface Urgency {
  label: string
  tone: 'danger' | 'warning'
}

/**
 * Qué tan encima está un turno que todavía espera la seña: ya pasó la hora,
 * es hoy o es mañana. Más adelante no apura, y sin seña pendiente tampoco.
 */
export function depositUrgency(turn: TurnDetails, today: string, nowTime: string): Urgency | undefined {
  const waiting = turn.estado === 'pendiente' && !turn.sena_recibida
  const isToday = turn.fecha === today
  const levels: [boolean, Urgency][] = [
    [turn.fecha < today || (isToday && turn.hora_inicio <= nowTime), { label: 'Ya pasó', tone: 'danger' }],
    [isToday, { label: 'Hoy', tone: 'warning' }],
    [turn.fecha === addDays(today, 1), { label: 'Mañana', tone: 'warning' }],
  ]
  return waiting ? levels.find(([applies]) => applies)?.[1] : undefined
}

/** Los turnos de la pestaña, por fecha y hora. */
export function depositsIn(turns: TurnDetails[], tab: DepositTab): TurnDetails[] {
  return turns.filter(tab.applies).sort(byDateAndTime)
}
