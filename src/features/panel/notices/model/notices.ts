import type { AdminProfessional, AdminSchedule, PublicService, TurnDetails } from '../../../../shared/types/contracts'
import { receiptsToReview } from '../../agenda/model/turns'
import { unstaffedServices, withoutSchedules } from '../../services/model/serviceStaff'

/** `setup`: falta configurar algo para poder reservar. `todo`: algo para resolver en el día a día. */
export type NoticeGroup = 'setup' | 'todo'

export interface Notice {
  id: string
  group: NoticeGroup
  title: string
  text: string
  action: { label: string; to: string }
}

/** Lo que hace falta para calcular los avisos. La configuración va sin definir mientras carga. */
export interface NoticeSources {
  setup?: {
    services: PublicService[]
    professionals: AdminProfessional[]
    schedules: AdminSchedule[]
  }
  /** Turnos pendientes desde hoy. */
  pending: TurnDetails[]
  /** Turnos confirmados de días anteriores a hoy. */
  overdue: TurnDetails[]
  tomorrow: string
}

/**
 * Avisos calculados con los datos: existen mientras el problema existe y
 * desaparecen solos al resolverlo. Primero la configuración, que bloquea
 * reservas; después lo del día a día.
 */
export function buildNotices(sources: NoticeSources): Notice[] {
  return [...(sources.setup ? setupNotices(sources.setup) : []), ...todoNotices(sources)]
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

function setupNotices({ services, professionals, schedules }: NonNullable<NoticeSources['setup']>): Notice[] {
  const active = professionals.filter((item) => item.activo)
  const team = active.length > 1
  const rules: [boolean, Notice][] = [
    [
      !services.some((service) => service.activo),
      {
        id: 'sin-servicios',
        group: 'setup',
        title: 'No hay servicios visibles',
        text: 'La página de reservas no tiene nada para ofrecer.',
        action: { label: 'Ir a Servicios', to: '/panel/servicios' },
      },
    ],
    [
      active.length === 0,
      {
        id: 'sin-profesionales',
        group: 'setup',
        title: 'No hay profesionales activos',
        text: 'Hace falta al menos uno, con sus horarios, para recibir reservas.',
        action: { label: 'Ir a Profesionales', to: '/panel/profesionales' },
      },
    ],
  ]
  return [
    ...rules.filter(([applies]) => applies).map(([, notice]) => notice),
    ...withoutSchedules(professionals, schedules).map((professional): Notice => ({
      id: `sin-horarios-${professional.id}`,
      group: 'setup',
      title: `${professional.nombre} no tiene horarios`,
      text: `Los clientes no pueden reservar con ${professional.nombre} hasta que cargues sus franjas.`,
      action: { label: 'Cargar horarios', to: `/panel/horarios?profesional=${professional.id}` },
    })),
    ...active
      .filter((professional) => team && professional.servicios.length === 0)
      .map((professional): Notice => ({
        id: `sin-servicios-${professional.id}`,
        group: 'setup',
        title: `${professional.nombre} no tiene servicios`,
        text: 'No aparece en la reserva de ningún servicio.',
        action: { label: 'Asignar servicios', to: '/panel/profesionales' },
      })),
    ...unstaffedServices(services, professionals, schedules).map((service): Notice => ({
      id: `servicio-sin-profesional-${service.id}`,
      group: 'setup',
      title: `"${service.nombre}" no se puede reservar`,
      text: 'Está visible, pero ningún profesional con horarios lo hace.',
      action: { label: 'Asignar profesional', to: '/panel/servicios' },
    })),
  ]
}

/** Turno de mañana con seña pedida que todavía no tiene comprobante. */
function missingDepositTomorrow(turn: TurnDetails, tomorrow: string): boolean {
  const unpaid = !turn.sena_recibida && !turn.comprobante_adjunto
  return turn.fecha === tomorrow && Number(turn.monto_sena) > 0 && unpaid
}

/**
 * Las listas en caché se actualizan en el lugar cuando cambia un turno: uno
 * recién marcado como atendido sigue en la lista de confirmados hasta que se
 * vuelve a pedir. Por eso se filtra otra vez por estado.
 */
function todoNotices({ tomorrow, ...sources }: NoticeSources): Notice[] {
  const pending = sources.pending.filter((turn) => turn.estado === 'pendiente')
  const overdue = sources.overdue.filter((turn) => turn.estado === 'confirmado')
  const toReview = receiptsToReview(pending).length
  const unpaid = pending.filter((turn) => missingDepositTomorrow(turn, tomorrow)).length
  const firstOverdue = overdue.map((turn) => turn.fecha).sort()[0]
  const rules: [boolean, Notice][] = [
    [
      toReview > 0,
      {
        id: 'comprobantes',
        group: 'todo',
        title: `${plural(toReview, 'comprobante', 'comprobantes')} por validar`,
        text: 'Revisalos para confirmar los turnos.',
        action: { label: 'Revisar', to: '/panel/senas' },
      },
    ],
    [
      unpaid > 0,
      {
        id: 'senas-manana',
        group: 'todo',
        title: `${plural(unpaid, 'turno', 'turnos')} de mañana sin seña`,
        text: 'Todavía no mandaron el comprobante. Conviene llamar al cliente.',
        action: { label: 'Ver turnos', to: '/panel/senas?pestana=missing' },
      },
    ],
    [
      overdue.length > 0,
      {
        id: 'turnos-sin-cerrar',
        group: 'todo',
        title: `${plural(overdue.length, 'turno pasado', 'turnos pasados')} sin cerrar`,
        text: 'Siguen como confirmados. Marcalos como atendidos para que los reportes den bien.',
        action: { label: 'Ir a la agenda', to: `/panel/agenda?fecha=${firstOverdue}` },
      },
    ],
  ]
  return rules.filter(([applies]) => applies).map(([, notice]) => notice)
}
