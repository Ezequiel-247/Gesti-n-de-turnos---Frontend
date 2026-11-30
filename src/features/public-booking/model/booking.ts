import { ApiError, ApiProtocolError } from '../../../shared/api/errors'
import type {
  AvailabilityDay,
  CreateBookingInput,
  PublicProfessional,
  PublicService,
} from '../../../shared/types/contracts'
import { depositApplies, isValidDepositAmount } from '../../../shared/booking/deposit'

export const DAYS_PER_WEEK = 7
const NOON_HOUR = 12

export interface CustomerFields {
  name: string
  surname: string
  phone: string
  email: string
}

export const EMPTY_CUSTOMER: CustomerFields = {
  name: '',
  surname: '',
  phone: '',
  email: '',
}

/** Lo que el cliente eligió en el primer paso. */
export interface BookingSelection {
  service?: PublicService
  professional?: PublicProfessional
  date?: string
  time: string
  wantsOptionalDeposit: boolean
  depositAmount: string
}

/** Primer día del calendario que todavía tiene lugar. */
export function firstOpenDay(days: AvailabilityDay[]): AvailabilityDay | undefined {
  return days.find((day) => !day.completo)
}

/** Inicio de la semana visible que contiene el día en `index`. */
export function weekStartOf(index: number): number {
  return Math.max(0, Math.floor(index / DAYS_PER_WEEK) * DAYS_PER_WEEK)
}

/** Separa los horarios en mañana (antes de las 12) y tarde. */
export function splitByDayPart(times: string[]): { morning: string[]; afternoon: string[] } {
  const isMorning = (time: string) => Number(time.slice(0, 2)) < NOON_HOUR
  return {
    morning: times.filter(isMorning),
    afternoon: times.filter((time) => !isMorning(time)),
  }
}

function hasCompleteSelection(selection: BookingSelection): boolean {
  return Boolean(selection.service && selection.date && selection.time)
}

/** La seña no aplica, o su importe está entre el mínimo y el precio. */
export function depositIsAcceptable(selection: BookingSelection): boolean {
  const { service, wantsOptionalDeposit, depositAmount } = selection
  return !service || !depositApplies(service, wantsOptionalDeposit) || isValidDepositAmount(depositAmount, service)
}

/** Servicio, día y horario elegidos, con los horarios ya cargados. */
export function canContinue(selection: BookingSelection, isLoadingTimes: boolean): boolean {
  return hasCompleteSelection(selection) && !isLoadingTimes
}

/** Cuerpo de `POST /api/publico/reservas/` según la modalidad de seña. */
export function buildBookingInput(
  selection: Required<Pick<BookingSelection, 'service' | 'date'>> & BookingSelection,
  customer: CustomerFields,
): CreateBookingInput {
  const { service, wantsOptionalDeposit } = selection
  const input: CreateBookingInput = {
    servicio: String(service.id),
    fecha: selection.date,
    hora_inicio: selection.time,
    nombre: customer.name.trim(),
    apellido: customer.surname.trim(),
    telefono: customer.phone.trim(),
    email: customer.email.trim(),
  }
  if (selection.professional) {
    input.profesional = selection.professional.id
  }
  if (service.modalidad_sena === 'opcional') {
    input.abonar_sena = wantsOptionalDeposit
  }
  if (depositApplies(service, wantsOptionalDeposit)) {
    input.monto_sena = selection.depositAmount
  }
  return input
}

/**
 * No se sabe si la reserva se creó: falla de red, respuesta ilegible o error
 * del servidor. El contrato prohíbe reenviarla sin verificar.
 */
export function isUncertainFailure(error: unknown): boolean {
  const isServerError = error instanceof ApiError && error.status >= 500
  return error instanceof TypeError || error instanceof ApiProtocolError || isServerError
}

/** El horario elegido se ocupó mientras el cliente completaba sus datos. */
export function isTimeUnavailable(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'time_unavailable'
}
