import { describe, expect, it } from 'vitest'
import type { PublicService } from '../../../../shared/types/contracts'
import { countByFilter, filterServices, upsertService } from './catalog'
import { EMPTY_SERVICE_FORM, toServiceInput, withDepositMode } from './serviceForm'

function service(id: number, nombre: string, changes: Partial<PublicService> = {}): PublicService {
  return {
    id,
    nombre,
    duracion_minutos: 30,
    precio: '1000.00',
    modalidad_sena: 'sin_sena',
    modalidad_sena_label: 'Sin seña',
    monto_sena: '0.00',
    activo: true,
    ...changes,
  }
}

const CATALOGO = [
  service(1, 'Corte'),
  service(2, 'Coloración', { modalidad_sena: 'opcional', monto_sena: '500.00' }),
  service(3, 'Alisado', { modalidad_sena: 'obligatoria', monto_sena: '900.00', activo: false }),
]

describe('catálogo', () => {
  it('filtra por estado o seña y busca sin distinguir mayúsculas', () => {
    expect(filterServices(CATALOGO, 'inactivos', '').map((s) => s.id)).toEqual([3])
    expect(filterServices(CATALOGO, 'opcional', '').map((s) => s.id)).toEqual([2])
    expect(filterServices(CATALOGO, 'todos', '  COLOR ').map((s) => s.id)).toEqual([2])
  })

  it('cuenta los servicios de cada filtro', () => {
    expect(countByFilter(CATALOGO)).toEqual({
      todos: 3,
      activos: 2,
      obligatoria: 1,
      opcional: 1,
      sin_sena: 1,
      inactivos: 1,
    })
  })

  it('agrega o reemplaza manteniendo el orden alfabético', () => {
    const renombrado = upsertService(CATALOGO, service(1, 'Barba'))
    expect(renombrado.map((s) => s.nombre)).toEqual(['Alisado', 'Barba', 'Coloración'])
  })
})

describe('formulario de servicio', () => {
  const completo = { ...EMPTY_SERVICE_FORM, nombre: ' Corte ', precio: '2.000' }

  it('arma el cuerpo de la API normalizando importes', () => {
    expect(toServiceInput(completo)).toEqual({
      ok: true,
      input: {
        nombre: 'Corte',
        duracion_servicio: 30,
        precio: '2000',
        modalidad_sena: 'sin_sena',
        monto_sena: '0.00',
        esta_activo: true,
      },
    })
  })

  it('exige monto si la modalidad tiene seña', () => {
    const conSena = withDepositMode(completo, 'obligatoria')

    expect(conSena.montoSena).toBe('')
    expect(toServiceInput(conSena)).toEqual({
      ok: false,
      error: 'Ingresá un precio y un monto de seña válidos.',
    })
  })

  it('conserva el monto al cambiar entre modalidades con seña y lo anula sin seña', () => {
    const opcional = { ...completo, modalidadSena: 'opcional' as const, montoSena: '500' }

    expect(withDepositMode(opcional, 'obligatoria').montoSena).toBe('500')
    expect(withDepositMode(opcional, 'sin_sena').montoSena).toBe('0')
  })
})
