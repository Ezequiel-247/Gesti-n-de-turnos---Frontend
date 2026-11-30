import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TurnDetails, TurnResponse } from '../../../shared/types/contracts'
import { cancelPublicTurn, getPublicTurn, uploadPublicReceipt } from './cancellation.api'
import {
  createPublicBooking,
  getPublicAvailabilityDays,
  getPublicServices,
  getServiceAvailability,
} from './public-booking.api'

export const publicBookingKeys = {
  services: ['public-booking', 'services'] as const,
  days: (serviceId?: number, professionalId?: number) => ['public-booking', 'days', serviceId, professionalId] as const,
  allTimes: ['public-booking', 'times'] as const,
  times: (serviceId?: number, date?: string, professionalId?: number) =>
    ['public-booking', 'times', serviceId, date, professionalId] as const,
  turn: (code: string) => ['public-booking', 'turn', code] as const,
}

/** Negocio y servicios activos. */
export function usePublicServices() {
  return useQuery({
    queryKey: publicBookingKeys.services,
    queryFn: ({ signal }) => getPublicServices(signal),
  })
}

/** Días del horizonte para el servicio, con su marca de completo (RN-04). */
export function useAvailabilityDays(serviceId?: number, professionalId?: number, enabled = true) {
  const ready = serviceId !== undefined && enabled
  return useQuery({
    queryKey: publicBookingKeys.days(serviceId, professionalId),
    queryFn: ready ? ({ signal }) => getPublicAvailabilityDays(serviceId, professionalId, signal) : skipToken,
  })
}

/** Horarios libres del servicio en la fecha; no consulta hasta tener ambos. */
export function useServiceTimes(serviceId?: number, date?: string, professionalId?: number) {
  const ready = serviceId !== undefined && Boolean(date)
  return useQuery({
    queryKey: publicBookingKeys.times(serviceId, date, professionalId),
    queryFn: ready
      ? ({ signal }) => getServiceAvailability(serviceId, date as string, professionalId, signal)
      : skipToken,
  })
}

/** Crea la reserva; nunca se reintenta sola (ver `createQueryClient`). */
export function useCreateBooking() {
  return useMutation({ mutationFn: createPublicBooking })
}

/** Turno al que da acceso el código de cancelación. */
export function usePublicTurn(code: string) {
  return useQuery({
    queryKey: publicBookingKeys.turn(code),
    queryFn: () => getPublicTurn(code),
    enabled: Boolean(code),
    select: (data) => data.turno,
  })
}

/** Guarda en caché el turno que devolvió una escritura. */
function useTurnCache(code: string) {
  const queryClient = useQueryClient()
  return (turno: TurnDetails) => queryClient.setQueryData<TurnResponse>(publicBookingKeys.turn(code), { turno })
}

/** Cancela el turno si la política del negocio lo permite (RN-06). */
export function useCancelPublicTurn(code: string) {
  const saveTurn = useTurnCache(code)
  return useMutation({
    mutationFn: () => cancelPublicTurn(code),
    onSuccess: ({ turno }) => saveTurn(turno),
  })
}

/** Adjunta o reemplaza el comprobante de la seña (RF-05). */
export function useUploadReceipt(code: string) {
  const saveTurn = useTurnCache(code)
  return useMutation({
    mutationFn: (file: File) => uploadPublicReceipt(code, file),
    onSuccess: ({ turno }) => saveTurn(turno),
  })
}
