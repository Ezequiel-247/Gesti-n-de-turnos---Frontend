import { depositApplies } from '../../../../shared/booking/deposit'
import { formatMoney } from '../../../../shared/format/money'
import type { CreateManualBookingInput, PublicService } from '../../../../shared/types/contracts'

export interface ManualBookingForm {
  fecha: string
  hora_inicio: string
  nombre: string
  apellido: string
  telefono: string
  email: string
  /** Quién pidió el turno cuando es para otra persona; vacío si lo pidió el cliente. */
  reservado_por: string
}

export function emptyManualBooking(fecha: string): ManualBookingForm {
  return { fecha, hora_inicio: '', nombre: '', apellido: '', telefono: '', email: '', reservado_por: '' }
}

export interface DepositChoice {
  wantsOptionalDeposit: boolean
  amount: string
}

/**
 * Cuerpo de `POST /api/panel/turnos/` según la modalidad de seña (RN-10).
 * El profesional se manda solo si se eligió (con agenda única lo resuelve la API).
 */
export function buildManualBookingInput(
  form: ManualBookingForm,
  service: PublicService,
  deposit: DepositChoice,
  professionalId?: number,
): CreateManualBookingInput {
  const input: CreateManualBookingInput = {
    servicio: String(service.id),
    fecha: form.fecha,
    hora_inicio: form.hora_inicio,
    nombre: form.nombre.trim(),
    apellido: form.apellido.trim(),
    telefono: form.telefono.trim(),
    email: form.email.trim(),
  }
  const requestedBy = form.reservado_por.trim()
  if (professionalId !== undefined) input.profesional = professionalId
  if (requestedBy) input.reservado_por = requestedBy
  if (service.modalidad_sena === 'opcional') input.abonar_sena = deposit.wantsOptionalDeposit
  if (depositApplies(service, deposit.wantsOptionalDeposit)) input.monto_sena = deposit.amount
  return input
}

/** Etiqueta de la política de seña del servicio. */
export function depositBadge(service: PublicService): string {
  const minimum = formatMoney(service.monto_sena)
  const badges = {
    sin_sena: 'Sin seña',
    opcional: `Seña opcional · mín. ${minimum}`,
    obligatoria: `Seña obligatoria · mín. ${minimum}`,
  }
  return badges[service.modalidad_sena]
}
