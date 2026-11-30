import { apiFetch, apiJson } from '../../../shared/api/client'
import type { PanelSessionResponse, SignInInput } from '../../../shared/types/contracts'

export async function getPanelSession(): Promise<PanelSessionResponse> {
  const response = await apiFetch('/api/panel/sesion/')
  return apiJson<PanelSessionResponse>(response)
}

export async function signIn(input: SignInInput): Promise<PanelSessionResponse> {
  const response = await apiFetch('/api/panel/sesion/', {
    method: 'POST',
    json: input,
  })
  return apiJson<PanelSessionResponse>(response)
}

export async function signOut(): Promise<void> {
  const response = await apiFetch('/api/panel/sesion/', { method: 'DELETE' })
  if (response.status !== 204) {
    await apiJson<{ detail: string }>(response)
  }
}
