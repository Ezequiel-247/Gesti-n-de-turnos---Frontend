import { apiFetch, apiJson } from '../../../shared/api/client'
import type {
  CreateManualBookingInput,
  PanelTurnAvailabilityResponse,
  PanelTurnsResponse,
  TurnAction,
  TurnResponse,
} from '../../../shared/types/contracts'

export async function createManualBooking(input: CreateManualBookingInput): Promise<TurnResponse> {
  const response = await apiFetch('/api/panel/turnos/', {
    method: 'POST',
    json: input,
  })
  return apiJson<TurnResponse>(response)
}

export async function getPanelTurn(turnId: number): Promise<TurnResponse> {
  const response = await apiFetch(`/api/panel/turnos/${turnId}/`)
  return apiJson<TurnResponse>(response)
}

export async function getPanelTurnAvailability(
  turnId: number,
  date: string,
  signal?: AbortSignal,
): Promise<PanelTurnAvailabilityResponse> {
  const query = new URLSearchParams({ fecha: date })
  const response = await apiFetch(`/api/panel/turnos/${turnId}/disponibilidad/?${query.toString()}`, { signal })
  return apiJson<PanelTurnAvailabilityResponse>(response)
}

/** Filtros del listado: un día o un rango, y opcionalmente estado y profesional. */
export interface TurnFilters {
  fecha?: string
  desde?: string
  hasta?: string
  estado?: string
  profesional?: number
}

export async function getPanelTurns(filters: TurnFilters): Promise<PanelTurnsResponse> {
  const entries = Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  const query = new URLSearchParams(entries.map(([key, value]) => [key, String(value)]))
  const response = await apiFetch(`/api/panel/turnos/?${query}`)
  return apiJson<PanelTurnsResponse>(response)
}

export async function performTurnAction(turnId: number, accion: TurnAction): Promise<TurnResponse> {
  const response = await apiFetch(`/api/panel/turnos/${turnId}/`, {
    method: 'POST',
    json: { accion },
  })
  return apiJson<TurnResponse>(response)
}

export async function downloadTurnReceipt(turnId: number): Promise<Blob> {
  const response = await apiFetch(`/api/panel/turnos/${turnId}/comprobante/`)
  return response.blob()
}

export async function reschedulePanelTurn(
  turnId: number,
  input: { accion: 'reprogramar'; fecha: string; hora_inicio: string },
): Promise<TurnResponse> {
  const response = await apiFetch(`/api/panel/turnos/${turnId}/`, {
    method: 'POST',
    json: input,
  })
  return apiJson<TurnResponse>(response)
}
