import type { AdminBreak, AdminBreakResponse, AdminSchedule } from '../../../../shared/types/contracts'

export const WEEK_DAYS = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 7, label: 'Domingo' },
]

/** Nombre del día ISO (lunes = 1). */
export function dayLabel(day: number): string {
  return WEEK_DAYS.find((item) => item.value === day)?.label ?? `Día ${day}`
}

/** Intervalo editable de una franja o un descanso. */
export interface TimeRange {
  start: string
  end: string
}

/** El fin es posterior al inicio (ambos en `HH:MM`). */
export function isValidRange({ start, end }: TimeRange): boolean {
  return start < end
}

const byStart = <T extends { hora_inicio: string }>(left: T, right: T) =>
  left.hora_inicio.localeCompare(right.hora_inicio)

/** Ordena por día y hora de inicio. */
export function sortSchedules(schedules: AdminSchedule[]): AdminSchedule[] {
  return [...schedules].sort((left, right) => left.dia_semana - right.dia_semana || byStart(left, right))
}

/** Agrega o reemplaza una franja manteniendo el orden. */
export function upsertSchedule(schedules: AdminSchedule[], schedule: AdminSchedule): AdminSchedule[] {
  return sortSchedules([...schedules.filter((item) => item.id !== schedule.id), schedule])
}

function withBreaks(schedule: AdminSchedule, change: (breaks: AdminBreak[]) => AdminBreak[]): AdminSchedule {
  return { ...schedule, descansos: change(schedule.descansos).sort(byStart) }
}

/** Agrega o reemplaza un descanso dentro de su franja. */
export function upsertBreak(
  schedules: AdminSchedule[],
  { horario_id, id, hora_inicio, hora_fin }: AdminBreakResponse['descanso'],
): AdminSchedule[] {
  const saved = { id, hora_inicio, hora_fin }
  return schedules.map((schedule) =>
    schedule.id === horario_id
      ? withBreaks(schedule, (breaks) => [...breaks.filter((item) => item.id !== id), saved])
      : schedule,
  )
}

/** Quita un descanso de cualquier franja. */
export function removeBreak(schedules: AdminSchedule[], breakId: number): AdminSchedule[] {
  return schedules.map((schedule) => withBreaks(schedule, (breaks) => breaks.filter((item) => item.id !== breakId)))
}

/** Totales del resumen semanal. */
export function weekSummary(schedules: AdminSchedule[]) {
  return {
    schedules: schedules.length,
    openDays: new Set(schedules.map((schedule) => schedule.dia_semana)).size,
    breaks: schedules.reduce((count, schedule) => count + schedule.descansos.length, 0),
  }
}

/** Días que atiende un profesional y el horario más amplio de su semana. */
export function professionalWeek(schedules: AdminSchedule[], professionalId: number) {
  const own = schedules.filter((schedule) => schedule.profesional_id === professionalId)
  const starts = own.map((schedule) => schedule.hora_inicio).sort()
  const ends = own.map((schedule) => schedule.hora_fin).sort()
  return {
    days: new Set(own.map((schedule) => schedule.dia_semana)),
    from: starts[0],
    to: ends[ends.length - 1],
  }
}

/** Minutos desde la medianoche de una hora `HH:MM`. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/** Horas enteras de la escala de la línea de tiempo: de la primera apertura al último cierre. */
export interface TimelineBounds {
  from: number
  to: number
}

const DEFAULT_BOUNDS: TimelineBounds = { from: 8, to: 20 }

export function timelineBounds(schedules: AdminSchedule[]): TimelineBounds {
  const starts = schedules.map((schedule) => toMinutes(schedule.hora_inicio))
  const ends = schedules.map((schedule) => toMinutes(schedule.hora_fin))
  return schedules.length
    ? { from: Math.floor(Math.min(...starts) / 60), to: Math.ceil(Math.max(...ends) / 60) }
    : DEFAULT_BOUNDS
}

/** Posición de una hora dentro de la escala, en porcentaje. */
export function positionIn(time: string, { from, to }: TimelineBounds): number {
  return ((toMinutes(time) - from * 60) / ((to - from) * 60)) * 100
}

/** Minutos de atención del día: las franjas menos sus descansos. */
export function openMinutes(schedules: AdminSchedule[]): number {
  const span = (range: { hora_inicio: string; hora_fin: string }) =>
    toMinutes(range.hora_fin) - toMinutes(range.hora_inicio)
  return schedules.reduce(
    (total, schedule) => total + span(schedule) - schedule.descansos.reduce((rest, item) => rest + span(item), 0),
    0,
  )
}

/** "11 h" o "7 h 30 min". */
export function formatHours(minutes: number): string {
  const rest = minutes % 60
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`
}
