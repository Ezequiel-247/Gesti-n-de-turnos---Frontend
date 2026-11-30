import { describe, expect, it } from 'vitest'
import type { AdminProfessional, AdminSchedule, PublicService, TurnDetails } from '../../../../shared/types/contracts'
import { buildNotices } from './notices'

const CORTE = { id: 1, nombre: 'Corte', activo: true } as PublicService
const PINTURA = { id: 2, nombre: 'Pintura', activo: true } as PublicService
const LUCIA: AdminProfessional = { id: 3, nombre: 'Lucía', activo: true, servicios: [1] }
const LEON: AdminProfessional = { id: 4, nombre: 'León', activo: true, servicios: [2] }
const FRANJA_LUCIA = { id: 9, profesional_id: 3, dia_semana: 1 } as AdminSchedule

function turn(changes: Partial<TurnDetails>): TurnDetails {
  return {
    id: 1,
    fecha: '2026-12-01',
    estado: 'pendiente',
    monto_sena: '3000.00',
    sena_recibida: false,
    comprobante_adjunto: false,
    estado_comprobante: '',
    ...changes,
  } as TurnDetails
}

const idsOf = (sources: Parameters<typeof buildNotices>[0]) => buildNotices(sources).map((notice) => notice.id)

describe('avisos del panel', () => {
  it('avisa del profesional sin horarios y del servicio que por eso nadie puede atender', () => {
    const ids = idsOf({
      setup: { services: [CORTE, PINTURA], professionals: [LUCIA, LEON], schedules: [FRANJA_LUCIA] },
      pending: [],
      overdue: [],
      tomorrow: '2026-12-01',
    })
    expect(ids).toEqual(['sin-horarios-4', 'servicio-sin-profesional-2'])
  })

  it('con un solo profesional con horarios, ese hace todos los servicios', () => {
    const ids = idsOf({
      setup: { services: [CORTE, PINTURA], professionals: [LUCIA], schedules: [FRANJA_LUCIA] },
      pending: [],
      overdue: [],
      tomorrow: '2026-12-01',
    })
    expect(ids).toEqual([])
  })

  it('suma comprobantes por validar, señas de mañana y turnos pasados sin cerrar', () => {
    const notices = buildNotices({
      pending: [
        turn({ id: 1, comprobante_adjunto: true, estado_comprobante: 'recibido', fecha: '2026-12-05' }),
        turn({ id: 2 }),
        turn({ id: 3, fecha: '2026-12-09' }),
      ],
      overdue: [turn({ id: 4, estado: 'confirmado', fecha: '2026-11-27' })],
      tomorrow: '2026-12-01',
    })
    expect(notices.map((notice) => notice.title)).toEqual([
      '1 comprobante por validar',
      '1 turno de mañana sin seña',
      '1 turno pasado sin cerrar',
    ])
    expect(notices[2].action.to).toBe('/panel/agenda?fecha=2026-11-27')
  })

  it('deja de contar un turno apenas cambia de estado, aunque siga en la lista en caché', () => {
    const atendido = turn({ id: 4, estado: 'atendido', fecha: '2026-11-27' })
    expect(idsOf({ pending: [], overdue: [atendido], tomorrow: '2026-12-01' })).toEqual([])
  })

  it('no calcula la configuración mientras carga', () => {
    expect(idsOf({ pending: [], overdue: [], tomorrow: '2026-12-01' })).toEqual([])
  })
})
