import { describe, expect, it } from 'vitest'
import { ApiError, errorMessage } from '../api/errors'
import { shouldRetry } from '../../app/queryClient'
import {
  addDays,
  businessToday,
  formatLongDate,
  formatMonth,
  formatWeekday,
} from './dates'
import { formatMoney, parseMoneyInput } from './money'

describe('fechas del negocio', () => {
  it('suma días cruzando meses y años', () => {
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('calcula hoy en Buenos Aires aunque en UTC ya sea mañana', () => {
    const casiMedianocheEnArgentina = new Date('2026-10-20T02:30:00Z')

    expect(businessToday(0, casiMedianocheEnArgentina)).toBe('2026-10-19')
    expect(businessToday(-6, casiMedianocheEnArgentina)).toBe('2026-10-13')
  })

  it('formatea en español sin correr el día', () => {
    expect(formatLongDate('2026-10-19')).toBe('lunes, 19 de octubre de 2026')
    expect(formatWeekday('2026-10-19', 'long')).toBe('lunes')
    expect(formatMonth('2026-10-19')).toBe('octubre de 2026')
  })
})

describe('importes', () => {
  it('usa punto de miles y coma decimal sin pasar por float', () => {
    expect(formatMoney('12000.00')).toBe('$ 12.000,00')
    expect(formatMoney('1500.5')).toBe('$ 1.500,50')
    expect(formatMoney('999')).toBe('$ 999,00')
  })
})

describe('mensajes de error', () => {
  it('prefiere el mensaje del error y si no hay usa el alternativo', () => {
    const deLaApi = new ApiError('Ese horario ya no está disponible.', { status: 409 })

    expect(errorMessage(deLaApi, 'Falló')).toBe('Ese horario ya no está disponible.')
    expect(errorMessage(new Error(''), 'Falló')).toBe('Falló')
    expect(errorMessage('texto', 'Falló')).toBe('Falló')
  })
})

describe('reintentos de consultas', () => {
  it('reintenta fallas transitorias pero no respuestas 4xx', () => {
    expect(shouldRetry(0, new TypeError('Failed to fetch'))).toBe(true)
    expect(shouldRetry(0, new ApiError('Caído', { status: 503 }))).toBe(true)
    expect(shouldRetry(2, new ApiError('Caído', { status: 503 }))).toBe(false)
    expect(shouldRetry(0, new ApiError('No existe', { status: 404 }))).toBe(false)
  })
})

describe('importes escritos por el usuario', () => {
  it.each([
    ['2000', '2000'],
    ['$ 2.000', '2000'],
    ['1.234.567', '1234567'],
    ['1500,5', '1500.5'],
    ['1.500,50', '1500.50'],
    ['1.500,555', '1500.55'],
    [',5', '0.5'],
    ['12,', '12'],
    ['12.5', '12.5'],
    ['1234.567', '1234.567'],
    ['', ''],
    ['abc', ''],
  ])('%s → %s', (escrito, esperado) => {
    expect(parseMoneyInput(escrito)).toBe(esperado)
  })
})
