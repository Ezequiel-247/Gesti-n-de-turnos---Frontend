import { apiFetch, apiJson } from '../../../shared/api/client'
import type { CancellationResponse, TurnDetails, TurnResponse } from '../../../shared/types/contracts'

export interface ReceiptUploadResponse {
  detail: string
  turno: TurnDetails
}

export async function getPublicTurn(code: string): Promise<TurnResponse> {
  const response = await apiFetch(`/api/publico/turnos/${encodeURIComponent(code)}/`)
  return apiJson<TurnResponse>(response)
}

export async function cancelPublicTurn(code: string): Promise<CancellationResponse> {
  const response = await apiFetch(`/api/publico/turnos/${encodeURIComponent(code)}/cancelacion/`, {
    method: 'POST',
    json: {},
  })
  return apiJson<CancellationResponse>(response)
}

export async function uploadPublicReceipt(code: string, file: File): Promise<ReceiptUploadResponse> {
  const formData = new FormData()
  formData.append('comprobante', file)

  const response = await apiFetch(`/api/publico/turnos/${encodeURIComponent(code)}/comprobante/`, {
    method: 'POST',
    body: formData,
  })
  return apiJson<ReceiptUploadResponse>(response)
}
