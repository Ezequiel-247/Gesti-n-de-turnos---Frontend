import { apiFetch, apiJson } from '../../../shared/api/client'
import type {
  BookingCreationResponse,
  CreateBookingInput,
  AvailabilityDaysResponse,
  PublicServicesResponse,
  ServiceAvailabilityResponse,
} from '../../../shared/types/contracts'

export async function getPublicServices(signal?: AbortSignal): Promise<PublicServicesResponse> {
  const response = await apiFetch('/api/publico/servicios/', { signal })
  return apiJson<PublicServicesResponse>(response)
}

/** Calendario del horizonte calculado para el servicio elegido (RN-04, RN-24). */
export async function getPublicAvailabilityDays(
  serviceId: number,
  professionalId?: number,
  signal?: AbortSignal,
): Promise<AvailabilityDaysResponse> {
  const query = new URLSearchParams({ servicio_id: String(serviceId) })
  if (professionalId !== undefined) query.set('profesional_id', String(professionalId))
  const response = await apiFetch(`/api/publico/disponibilidad/dias/?${query.toString()}`, {
    signal,
  })
  return apiJson<AvailabilityDaysResponse>(response)
}

/** Horarios libres del servicio en la fecha, para el profesional elegido (RN-22). */
export async function getServiceAvailability(
  serviceId: number,
  date: string,
  professionalId?: number,
  signal?: AbortSignal,
): Promise<ServiceAvailabilityResponse> {
  const query = new URLSearchParams({
    servicio_id: String(serviceId),
    fecha: date,
  })
  if (professionalId !== undefined) query.set('profesional_id', String(professionalId))
  const response = await apiFetch(`/api/publico/disponibilidad/?${query.toString()}`, { signal })
  return apiJson<ServiceAvailabilityResponse>(response)
}

export async function createPublicBooking(input: CreateBookingInput): Promise<BookingCreationResponse> {
  const response = await apiFetch('/api/publico/reservas/', {
    method: 'POST',
    json: input,
  })
  return apiJson<BookingCreationResponse>(response)
}
