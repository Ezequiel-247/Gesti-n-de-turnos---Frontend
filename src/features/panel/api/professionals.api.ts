import { apiFetch, apiJson } from '../../../shared/api/client'
import type {
  AdminProfessionalInput,
  AdminProfessionalResponse,
  AdminProfessionalsResponse,
} from '../../../shared/types/contracts'

export async function getPanelProfessionals(): Promise<AdminProfessionalsResponse> {
  const response = await apiFetch('/api/panel/profesionales/')
  return apiJson<AdminProfessionalsResponse>(response)
}

export async function createPanelProfessional(input: AdminProfessionalInput): Promise<AdminProfessionalResponse> {
  const response = await apiFetch('/api/panel/profesionales/', { method: 'POST', json: input })
  return apiJson<AdminProfessionalResponse>(response)
}

export async function updatePanelProfessional(
  professionalId: number,
  input: Partial<AdminProfessionalInput>,
): Promise<AdminProfessionalResponse> {
  const response = await apiFetch(`/api/panel/profesionales/${professionalId}/`, { method: 'PATCH', json: input })
  return apiJson<AdminProfessionalResponse>(response)
}

/** Con turnos responde 409: hay que desactivarlo en lugar de borrarlo (RN-18). */
export async function deletePanelProfessional(professionalId: number): Promise<void> {
  await apiFetch(`/api/panel/profesionales/${professionalId}/`, { method: 'DELETE' })
}
