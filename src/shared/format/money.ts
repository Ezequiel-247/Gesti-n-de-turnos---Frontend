import type { Money } from '../types/contracts'

export function formatMoney(value: Money): string {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value)
  if (!match) {
    return `$ ${value}`
  }

  const integerPart = match[1].replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const decimalPart = (match[2] ?? '').padEnd(2, '0').slice(0, 2)
  return `$ ${integerPart},${decimalPart}`
}

const NOT_MONEY = /[^\d.,]/g

/** "1.500,50" → "1500.50": la coma es el separador decimal. */
function withDecimalComma(cleaned: string, commaIndex: number): string {
  const integerPart = cleaned.slice(0, commaIndex).replace(/[.,]/g, '')
  const decimalPart = cleaned.slice(commaIndex + 1).replace(/[.,]/g, '').slice(0, 2)
  return decimalPart ? `${integerPart || '0'}.${decimalPart}` : integerPart
}

/** Un solo punto seguido de tres cifras ("2.000") es de miles, no decimal. */
function isThousandsDot(integerPart: string, decimalPart?: string): boolean {
  return decimalPart?.length === 3 && integerPart.length > 0 && integerPart.length <= 3
}

/** Sin coma: los puntos son de miles salvo un único punto decimal ("12.5"). */
function withDots(cleaned: string): string {
  const [integerPart, decimalPart] = cleaned.split('.')
  const dotCount = cleaned.split('.').length - 1
  const dotsAreThousands = dotCount > 1 || isThousandsDot(integerPart, decimalPart)
  return dotsAreThousands ? cleaned.replace(/\./g, '') : cleaned
}

/**
 * Importe escrito como en Argentina, convertido al formato de la API.
 *
 * Acepta "$ 2.000", "1.500,50" o "12.5" y devuelve "2000", "1500.50" o
 * "12.5"; vacío si no hay cifras.
 */
export function parseMoneyInput(value: string): Money {
  const cleaned = value.trim().replace(NOT_MONEY, '')
  const commaIndex = cleaned.lastIndexOf(',')
  return commaIndex >= 0 ? withDecimalComma(cleaned, commaIndex) : withDots(cleaned)
}
