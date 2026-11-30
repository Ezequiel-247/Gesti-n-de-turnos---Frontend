import type { Tone } from '../ui/styles'

interface TurnStateInfo {
  label: string
  tone: Tone
}

const TURN_STATES: Record<string, TurnStateInfo> = {
  pendiente: { label: 'Pendiente de seña', tone: 'warning' },
  confirmado: { label: 'Confirmado', tone: 'success' },
  atendido: { label: 'Atendido', tone: 'brand' },
  cancelado: { label: 'Cancelado', tone: 'danger' },
}

/** Nombre y color del estado del turno (sección 5.1). */
export function turnState(state: string): TurnStateInfo {
  return TURN_STATES[state] ?? { label: state, tone: 'neutral' }
}
