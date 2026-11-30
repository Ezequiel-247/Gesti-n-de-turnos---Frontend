import { formatMoney } from '../format/money'
import type { PublicService } from '../types/contracts'

/**
 * Reglas de seña que ve el cliente (RN-07, ADR 0007). El backend las vuelve a
 * validar; aquí solo guían el formulario.
 */

/** La reserva lleva seña: obligatoria, u opcional y el cliente la eligió. */
export function depositApplies(
  service: PublicService,
  wantsOptionalDeposit: boolean,
): boolean {
  const optionalChosen = service.modalidad_sena === 'opcional' && wantsOptionalDeposit
  return service.modalidad_sena === 'obligatoria' || optionalChosen
}

function isNumericAmount(amount: string): boolean {
  return amount.trim() !== '' && Number.isFinite(Number(amount))
}

function isWithinRange(amount: string, service: PublicService): boolean {
  const value = Number(amount)
  return value >= Number(service.monto_sena) && value <= Number(service.precio)
}

/** Importe entre la seña mínima y el precio, inclusive. */
export function isValidDepositAmount(amount: string, service: PublicService): boolean {
  return isNumericAmount(amount) && isWithinRange(amount, service)
}

/** Explicación de la modalidad de seña del servicio. */
export function depositDescription(service: PublicService): string {
  const minimum = formatMoney(service.monto_sena)
  const descriptions = {
    sin_sena: 'Este servicio no requiere seña.',
    opcional: `Podés elegir si querés señar. El mínimo es ${minimum}.`,
    obligatoria: `Este servicio requiere una seña mínima de ${minimum}.`,
  }
  return descriptions[service.modalidad_sena]
}

/** Título del importe destacado en la barra inferior. */
export function depositHeadline(service?: PublicService): string {
  const headlines = {
    sin_sena: 'Total servicio',
    opcional: 'Seña opcional',
    obligatoria: 'Seña requerida',
  }
  return service ? headlines[service.modalidad_sena] : headlines.sin_sena
}

/** Importe destacado: la seña mínima si aplica, si no el precio. */
export function highlightedAmount(
  service: PublicService,
  wantsOptionalDeposit: boolean,
): string {
  return depositApplies(service, wantsOptionalDeposit)
    ? service.monto_sena
    : service.precio
}
