import { apiFetch, apiJson } from '../../../shared/api/client'
import type { DailyReportResponse } from '../../../shared/types/contracts'

export async function getDailyReport(fecha: string): Promise<DailyReportResponse> {
  const query = new URLSearchParams({ fecha })
  const response = await apiFetch(`/api/panel/reportes/diario/?${query}`)
  return apiJson<DailyReportResponse>(response)
}

export async function downloadTurnsReport(desde: string, hasta: string): Promise<Blob> {
  const query = new URLSearchParams({ desde, hasta })
  const response = await apiFetch(`/api/panel/exportaciones/turnos/?${query}`)
  return response.blob()
}
