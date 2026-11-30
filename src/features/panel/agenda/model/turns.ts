import type { TurnAction, TurnDetails } from '../../../../shared/types/contracts'
import type { ConfirmRequest } from '../../../../shared/ui/useConfirm'
import type { Tone } from '../../../../shared/ui/styles'

export const TURN_STATES = [
  { value: '', label: 'Todos los estados' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'atendido', label: 'Atendido' },
  { value: 'cancelado', label: 'Cancelado' },
]

/** Nombre visible del estado del turno. */
export function stateLabel(state: string): string {
  return TURN_STATES.find((item) => item.value === state)?.label ?? state
}

/** Comprobante recibido y sin revisar (CU-02). */
export function awaitsReceiptReview(turn: TurnDetails): boolean {
  return turn.estado_comprobante === 'recibido' && turn.comprobante_adjunto
}

export type DepositTone = 'validated' | 'review' | 'rejected' | 'neutral'

/** Color de la etiqueta de cada situación de la seña. */
export const DEPOSIT_TONES: Record<DepositTone, Tone> = {
  validated: 'success',
  review: 'brand',
  rejected: 'danger',
  neutral: 'neutral',
}

const DEPOSIT_RULES: { applies: (turn: TurnDetails) => boolean; label: string; tone: DepositTone }[] = [
  { applies: (turn) => Number(turn.monto_sena) <= 0, label: 'Sin seña', tone: 'neutral' },
  { applies: (turn) => turn.sena_recibida, label: 'Seña validada', tone: 'validated' },
  { applies: awaitsReceiptReview, label: 'Comprobante recibido', tone: 'review' },
  { applies: (turn) => turn.estado_comprobante === 'rechazado', label: 'Comprobante rechazado', tone: 'rejected' },
  { applies: (turn) => turn.comprobante_adjunto, label: 'Comprobante adjunto', tone: 'neutral' },
  { applies: () => true, label: 'Comprobante pendiente de carga', tone: 'neutral' },
]

/** Situación de la seña: la primera regla que se cumple. */
export function depositStatus(turn: TurnDetails): { label: string; tone: DepositTone } {
  const rule = DEPOSIT_RULES.find((item) => item.applies(turn)) ?? DEPOSIT_RULES[DEPOSIT_RULES.length - 1]
  return { label: rule.label, tone: rule.tone }
}

const MODIFIABLE_STATES = new Set(['pendiente', 'confirmado'])

/** Acciones que el estado del turno permite (sección 5.1). */
export function availableActions(turn: TurnDetails) {
  return {
    attend: turn.estado === 'confirmado',
    previewReceipt: turn.comprobante_adjunto,
    reviewReceipt: turn.estado === 'pendiente' && awaitsReceiptReview(turn),
    modify: MODIFIABLE_STATES.has(turn.estado),
  }
}

/** Acciones que piden confirmación antes de ejecutarse. */
export const CONFIRMATION_QUESTIONS: Partial<Record<TurnAction, ConfirmRequest>> = {
  cancelar: {
    title: '¿Cancelar este turno?',
    message: 'El horario vuelve a quedar libre para otras reservas. Al cliente no le llega ningún aviso: avisale vos.',
    confirmLabel: 'Sí, cancelar turno',
    tone: 'danger',
  },
}

/** Turnos confirmados y pendientes de la lista. */
export function countActive(turns: TurnDetails[]) {
  return {
    confirmed: turns.filter((turn) => turn.estado === 'confirmado').length,
    pending: turns.filter((turn) => turn.estado === 'pendiente').length,
  }
}

const RECEIPT_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

/** Tipo del archivo sin parámetros, si el navegador puede mostrarlo. */
export function previewableType(mimeType: string): string | undefined {
  const type = mimeType.split(';')[0].trim().toLowerCase()
  return type in RECEIPT_EXTENSIONS ? type : undefined
}

/** Nombre de descarga del comprobante. */
export function receiptFileName(turnId: number, type: string): string {
  return `comprobante_turno_${turnId}.${RECEIPT_EXTENSIONS[type] ?? 'jpg'}`
}

export interface PrimaryAction {
  action: TurnAction
  label: string
}

/**
 * Acción más probable para el turno, que se ofrece a la vista: validar la
 * seña si hay comprobante para revisar, o marcarlo atendido si está confirmado.
 */
export function primaryAction(turn: TurnDetails): PrimaryAction | undefined {
  const allowed = availableActions(turn)
  const candidates: [boolean, PrimaryAction][] = [
    [allowed.reviewReceipt, { action: 'validar_sena', label: 'Validar seña' }],
    [allowed.attend, { action: 'marcar_atendido', label: 'Marcar atendido' }],
  ]
  return candidates.find(([applies]) => applies)?.[1]
}

/** Turnos que todavía no terminaron y siguen en pie, ordenados por hora. */
export function upcomingTurns(turns: TurnDetails[], nowTime: string): TurnDetails[] {
  return turns
    .filter((turn) => MODIFIABLE_STATES.has(turn.estado) && turn.hora_fin > nowTime)
    .sort((left, right) => left.hora_inicio.localeCompare(right.hora_inicio))
}

/** Turnos con un comprobante de seña esperando revisión, por fecha y hora. */
export function receiptsToReview(turns: TurnDetails[]): TurnDetails[] {
  return turns.filter((turn) => availableActions(turn).reviewReceipt).sort(byDateAndTime)
}

/** Orden por fecha y hora de inicio. */
export function byDateAndTime(left: TurnDetails, right: TurnDetails): number {
  return `${left.fecha}${left.hora_inicio}`.localeCompare(`${right.fecha}${right.hora_inicio}`)
}
