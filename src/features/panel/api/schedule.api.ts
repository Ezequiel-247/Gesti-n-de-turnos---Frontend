import { apiFetch, apiJson } from '../../../shared/api/client'
import type {
  AdminBreakInput,
  AdminBreakResponse,
  AdminScheduleInput,
  AdminScheduleResponse,
  AdminSchedulesResponse,
} from '../../../shared/types/contracts'

export async function getPanelSchedules(): Promise<AdminSchedulesResponse> {
  const response = await apiFetch('/api/panel/horarios/')
  return apiJson<AdminSchedulesResponse>(response)
}

export async function createPanelSchedule(input: AdminScheduleInput): Promise<AdminScheduleResponse> {
  const response = await apiFetch('/api/panel/horarios/', {
    method: 'POST',
    json: input,
  })
  return apiJson<AdminScheduleResponse>(response)
}

export async function updatePanelSchedule(
  scheduleId: number,
  input: Partial<AdminScheduleInput>,
): Promise<AdminScheduleResponse> {
  const response = await apiFetch(`/api/panel/horarios/${scheduleId}/`, {
    method: 'PATCH',
    json: input,
  })
  return apiJson<AdminScheduleResponse>(response)
}

export async function deletePanelSchedule(scheduleId: number): Promise<void> {
  await apiFetch(`/api/panel/horarios/${scheduleId}/`, { method: 'DELETE' })
}

export async function createPanelBreak(scheduleId: number, input: AdminBreakInput): Promise<AdminBreakResponse> {
  const response = await apiFetch(`/api/panel/horarios/${scheduleId}/descansos/`, { method: 'POST', json: input })
  return apiJson<AdminBreakResponse>(response)
}

export async function updatePanelBreak(breakId: number, input: Partial<AdminBreakInput>): Promise<AdminBreakResponse> {
  const response = await apiFetch(`/api/panel/descansos/${breakId}/`, {
    method: 'PATCH',
    json: input,
  })
  return apiJson<AdminBreakResponse>(response)
}

export async function deletePanelBreak(breakId: number): Promise<void> {
  await apiFetch(`/api/panel/descansos/${breakId}/`, { method: 'DELETE' })
}
