import { describe, expect, it } from 'vitest'
import { ApiError, ApiProtocolError } from '../../../shared/api/errors'
import type { PublicService } from '../../../shared/types/contracts'
import {
  buildBookingInput,
  canContinue,
  depositIsAcceptable,
  EMPTY_CUSTOMER,
  isTimeUnavailable,
  isUncertainFailure,
  splitByDayPart,
  weekStartOf,
  type BookingSelection,
} from './booking'
import { depositApplies, highlightedAmount, isValidDepositAmount } from '../../../shared/booking/deposit'

function service(modalidad: PublicService['modalidad_sena']): PublicService {
  return {
    id: 1,
    nombre: 'Coloración',
    duracion_minutos: 90,
    precio: '12000.00',
    modalidad_sena: modalidad,
    modalidad_sena_label: modalidad,
    monto_sena: modalidad === 'sin_sena' ? '0.00' : '3000.00',
    activo: true,
  }
}

function selection(changes: Partial<BookingSelection> = {}): BookingSelection {
  return {
    service: service('obligatoria'),
    date: '2026-10-19',
    time: '09:00',
    wantsOptionalDeposit: false,
    depositAmount: '3000.00',
    ...changes,
  }
}

describe('seña (ADR 0007)', () => {
  it('aplica si es obligatoria, u opcional y elegida', () => {
    expect(depositApplies(service('obligatoria'), false)).toBe(true)
    expect(depositApplies(service('opcional'), true)).toBe(true)
    expect(depositApplies(service('opcional'), false)).toBe(false)
    expect(depositApplies(service('sin_sena'), true)).toBe(false)
  })

  it('acepta importes entre el mínimo y el precio, inclusive', () => {
    const conSena = service('obligatoria')
    expect(isValidDepositAmount('3000', conSena)).toBe(true)
    expect(isValidDepositAmount('12000', conSena)).toBe(true)
    expect(isValidDepositAmount('2999.99', conSena)).toBe(false)
    expect(isValidDepositAmount('12000.01', conSena)).toBe(false)
    expect(isValidDepositAmount('', conSena)).toBe(false)
    expect(isValidDepositAmount('abc', conSena)).toBe(false)
  })

  it('destaca la seña si aplica y si no el precio', () => {
    expect(highlightedAmount(service('opcional'), false)).toBe('12000.00')
    expect(highlightedAmount(service('opcional'), true)).toBe('3000.00')
  })
})

describe('selección', () => {
  it('permite continuar con día y horario elegidos y valida la seña aparte', () => {
    expect(canContinue(selection(), false)).toBe(true)
    expect(canContinue(selection({ time: '' }), false)).toBe(false)
    expect(canContinue(selection(), true)).toBe(false)
    expect(depositIsAcceptable(selection({ depositAmount: '100' }))).toBe(false)
    expect(depositIsAcceptable(selection({ service: service('sin_sena'), depositAmount: '' }))).toBe(true)
  })

  it('agrupa horarios y calcula la semana visible', () => {
    expect(splitByDayPart(['09:00', '11:30', '12:00', '18:00'])).toEqual({
      morning: ['09:00', '11:30'],
      afternoon: ['12:00', '18:00'],
    })
    expect(weekStartOf(0)).toBe(0)
    expect(weekStartOf(9)).toBe(7)
    expect(weekStartOf(-1)).toBe(0)
  })
})

describe('cuerpo de la reserva', () => {
  const customer = { ...EMPTY_CUSTOMER, name: ' Ana ', surname: 'Pérez', phone: '11', email: 'a@b.c' }

  it('opcional sin elegir: abonar_sena falso y sin monto', () => {
    const input = buildBookingInput(
      { ...selection({ service: service('opcional') }), service: service('opcional'), date: '2026-10-19' },
      customer,
    )

    expect(input).toMatchObject({ nombre: 'Ana', abonar_sena: false })
    expect(input).not.toHaveProperty('monto_sena')
  })

  it('obligatoria: envía el importe elegido y no abonar_sena', () => {
    const elegida = selection({ depositAmount: '5000' })
    const input = buildBookingInput({ ...elegida, service: service('obligatoria'), date: '2026-10-19' }, customer)

    expect(input.monto_sena).toBe('5000')
    expect(input).not.toHaveProperty('abonar_sena')
  })
})

describe('errores al reservar', () => {
  it('distingue envíos inciertos de rechazos definitivos', () => {
    expect(isUncertainFailure(new TypeError('Failed to fetch'))).toBe(true)
    expect(isUncertainFailure(new ApiProtocolError('JSON inválido'))).toBe(true)
    expect(isUncertainFailure(new ApiError('Caído', { status: 500 }))).toBe(true)
    expect(isUncertainFailure(new ApiError('Ocupado', { status: 409 }))).toBe(false)
  })

  it('reconoce el horario ocupado', () => {
    const ocupado = new ApiError('Ocupado', { status: 409, code: 'time_unavailable' })
    expect(isTimeUnavailable(ocupado)).toBe(true)
    expect(isTimeUnavailable(new ApiError('Otro', { status: 409, code: 'conflict' }))).toBe(false)
  })
})
