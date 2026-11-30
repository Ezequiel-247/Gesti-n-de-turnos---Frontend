import { parseMoneyInput } from '../../../../shared/format/money'
import type { AdminServiceInput, DepositMode, PublicService } from '../../../../shared/types/contracts'

export interface ServiceFormValues {
  nombre: string
  duracion: string
  precio: string
  modalidadSena: DepositMode
  montoSena: string
  activo: boolean
}

export const EMPTY_SERVICE_FORM: ServiceFormValues = {
  nombre: '',
  duracion: '30',
  precio: '',
  modalidadSena: 'sin_sena',
  montoSena: '0',
  activo: true,
}

export const DEPOSIT_MODES: { value: DepositMode; label: string }[] = [
  { value: 'sin_sena', label: 'Sin seña' },
  { value: 'opcional', label: 'Seña opcional' },
  { value: 'obligatoria', label: 'Seña obligatoria' },
]

export function isDepositMode(value: string): value is DepositMode {
  return DEPOSIT_MODES.some((mode) => mode.value === value)
}

/** Valores del formulario para editar un servicio, o vacíos para crearlo. */
export function toFormValues(service?: PublicService): ServiceFormValues {
  return service
    ? {
        nombre: service.nombre,
        duracion: String(service.duracion_minutos),
        precio: service.precio,
        modalidadSena: service.modalidad_sena,
        montoSena: service.monto_sena,
        activo: service.activo,
      }
    : EMPTY_SERVICE_FORM
}

/**
 * Cambia la modalidad de seña. Sin seña, el monto vuelve a cero; al pasar a
 * una modalidad con seña desde un monto nulo, queda vacío para completarlo.
 */
export function withDepositMode(form: ServiceFormValues, mode: DepositMode): ServiceFormValues {
  const amountWithDeposit = Number(form.montoSena) > 0 ? form.montoSena : ''
  const montoSena = mode === 'sin_sena' ? '0' : amountWithDeposit
  return { ...form, modalidadSena: mode, montoSena }
}

export type ServiceInputResult = { ok: true; input: AdminServiceInput } | { ok: false; error: string }

/** Convierte el formulario al cuerpo de la API, o explica qué falta. */
export function toServiceInput(form: ServiceFormValues): ServiceInputResult {
  const precio = parseMoneyInput(form.precio)
  const sinSena = form.modalidadSena === 'sin_sena'
  const montoSena = sinSena ? '0.00' : parseMoneyInput(form.montoSena)
  const isComplete = Boolean(precio) && Boolean(montoSena)
  return isComplete
    ? {
        ok: true,
        input: {
          nombre: form.nombre.trim(),
          duracion_servicio: Number(form.duracion),
          precio,
          modalidad_sena: form.modalidadSena,
          monto_sena: montoSena,
          esta_activo: form.activo,
        },
      }
    : { ok: false, error: 'Ingresá un precio y un monto de seña válidos.' }
}

/** Vista previa del importe tal como se guardará. */
export function moneyPreview(value: string, format: (money: string) => string): string {
  const parsed = parseMoneyInput(value)
  return parsed ? format(parsed) : '—'
}
