/**
 * Fechas del negocio en formato `YYYY-MM-DD`.
 *
 * El backend interpreta fechas y horas en la zona del negocio (RNF-08), así que
 * "hoy" se calcula en esa zona y no en la del navegador.
 */

export const BUSINESS_TIME_ZONE = 'America/Argentina/Buenos_Aires'

const isoDateInZone = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Suma días a una fecha `YYYY-MM-DD`, sin depender de la zona horaria. */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Fecha de hoy en la zona del negocio, desplazada `offsetDays` días. */
export function businessToday(offsetDays = 0, now: Date = new Date()): string {
  return addDays(isoDateInZone.format(now), offsetDays)
}

/** Mediodía de la fecha en la zona del negocio: evita saltos de día al formatear. */
function middayOf(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00-03:00`)
}

function formatWith(isoDate: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('es-AR', {
    ...options,
    timeZone: BUSINESS_TIME_ZONE,
  }).format(middayOf(isoDate))
}

/** "lunes, 19 de octubre de 2026". */
export function formatLongDate(isoDate: string): string {
  return formatWith(isoDate, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** "lun" o "lunes". */
export function formatWeekday(isoDate: string, style: 'short' | 'long' = 'short'): string {
  return formatWith(isoDate, { weekday: style })
}

/** "oct" (mes abreviado, sin punto). */
export function formatShortMonth(isoDate: string): string {
  return formatWith(isoDate, { month: 'short' }).replace('.', '')
}

/** "Lun 19 oct": día de la semana con mayúscula, número y mes abreviado. */
export function formatShortDate(isoDate: string): string {
  const weekday = formatWeekday(isoDate)
  return `${weekday[0].toUpperCase()}${weekday.slice(1)} ${Number(isoDate.slice(8))} ${formatShortMonth(isoDate)}`
}

/** "octubre de 2026". */
export function formatMonth(isoDate: string): string {
  return formatWith(isoDate, { month: 'long', year: 'numeric' })
}

const timeInZone = new Intl.DateTimeFormat('en-GB', {
  timeZone: BUSINESS_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Hora actual del negocio en formato `HH:MM`. */
export function businessNowTime(now: Date = new Date()): string {
  return timeInZone.format(now)
}
