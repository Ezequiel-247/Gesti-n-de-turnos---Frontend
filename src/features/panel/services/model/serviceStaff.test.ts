import { describe, expect, it } from 'vitest'
import type { AdminProfessional, AdminSchedule, PublicService } from '../../../../shared/types/contracts'
import { initialStaff, staffChanges, unstaffedServices } from './serviceStaff'

const LUCIA: AdminProfessional = { id: 3, nombre: 'Lucía', activo: true, servicios: [1, 2] }
const MARTIN: AdminProfessional = { id: 4, nombre: 'Martín', activo: true, servicios: [2] }
const PEDRO: AdminProfessional = { id: 5, nombre: 'Pedro', activo: false, servicios: [7] }

describe('quién hace cada servicio', () => {
  it('parte de quienes ya lo hacen, o del único profesional si el servicio es nuevo', () => {
    expect(initialStaff(2, [LUCIA, MARTIN])).toEqual([3, 4])
    expect(initialStaff(undefined, [LUCIA])).toEqual([3])
    expect(initialStaff(undefined, [LUCIA, MARTIN])).toEqual([])
  })

  it('actualiza solo a quienes cambian', () => {
    expect(staffChanges(1, [LUCIA, MARTIN], [4])).toEqual([
      { professionalId: 3, servicios: [2] },
      { professionalId: 4, servicios: [2, 1] },
    ])
    expect(staffChanges(2, [LUCIA, MARTIN], [3, 4])).toEqual([])
  })

  it('detecta servicios visibles que solo hace alguien inactivo, sin horarios, o nadie', () => {
    const service = (id: number, activo = true) => ({ id, nombre: `S${id}`, activo }) as PublicService
    const franja = (profesional_id: number) => ({ id: profesional_id, profesional_id, dia_semana: 1 }) as AdminSchedule
    const services = [service(1), service(2), service(7), service(9), service(8, false)]
    const unstaffed = unstaffedServices(services, [LUCIA, MARTIN, PEDRO], [franja(3)])
    expect(unstaffed.map((item) => item.id)).toEqual([7, 9])
    expect(unstaffedServices([service(9)], [], [])).toEqual([])
  })
})
