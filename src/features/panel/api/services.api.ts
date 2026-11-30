import { apiFetch, apiJson } from '../../../shared/api/client'
import type { AdminServiceInput, AdminServiceResponse, AdminServicesResponse } from '../../../shared/types/contracts'

export async function getPanelServices(): Promise<AdminServicesResponse> {
  const response = await apiFetch('/api/panel/servicios/')
  return apiJson<AdminServicesResponse>(response)
}

export async function createPanelService(input: AdminServiceInput): Promise<AdminServiceResponse> {
  const response = await apiFetch('/api/panel/servicios/', {
    method: 'POST',
    json: input,
  })
  return apiJson<AdminServiceResponse>(response)
}

export async function updatePanelService(
  serviceId: number,
  input: Partial<AdminServiceInput>,
): Promise<AdminServiceResponse> {
  const response = await apiFetch(`/api/panel/servicios/${serviceId}/`, {
    method: 'PATCH',
    json: input,
  })
  return apiJson<AdminServiceResponse>(response)
}

export async function deletePanelService(serviceId: number): Promise<void> {
  await apiFetch(`/api/panel/servicios/${serviceId}/`, {
    method: 'DELETE',
  })
}
