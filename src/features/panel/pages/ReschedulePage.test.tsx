import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { ReschedulePage } from './ReschedulePage'

const TURNO = {
  id: 7,
  fecha: '2026-10-19',
  hora_inicio: '10:00',
  hora_fin: '10:30',
  estado: 'confirmado',
  servicio: { id: 1, nombre: 'Corte' },
  profesional: { id: 3, nombre: 'Lucía' },
  precio_cobrado: '8000.00',
  monto_sena: '3000.00',
  sena_recibida: true,
  servicio_pagado: false,
  saldo_pendiente: '5000.00',
  comprobante_adjunto: true,
  estado_comprobante: 'validado',
  cliente: { id: 1, nombre: 'Ana', apellido: 'Pérez', telefono: '11', email: '', reservado_por: '' },
}

describe('ReschedulePage', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('mueve el turno a un horario libre y vuelve a la agenda', async () => {
    const fetchMock = vi.fn(
      fakeApi([
        { path: '/api/panel/turnos/7/', body: { turno: TURNO } },
        {
          path: '/api/panel/turnos/7/disponibilidad/',
          body: { turno_id: 7, fecha: '2026-10-20', horarios: ['09:00', '11:30'] },
        },
        { path: '/api/panel/csrf/', body: {} },
        { method: 'POST', path: '/api/panel/turnos/7/', body: { turno: TURNO } },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<ReschedulePage />, {
      route: '/panel/turnos/7/reprogramar',
      path: '/panel/turnos/:turnoId/reprogramar',
    })

    expect(await screen.findByText('$ 3.000,00 · validada')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar reprogramación' })).toBeDisabled()
    await user.click(await screen.findByRole('button', { name: '11:30' }))
    expect(screen.getByText(/· 11:30$/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar reprogramación' }))

    expect(await screen.findByLabelText('ruta actual')).toHaveTextContent('/panel/agenda')
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST' && i.body) ?? []
    expect(JSON.parse(String(init?.body))).toMatchObject({ accion: 'reprogramar', hora_inicio: '11:30' })
  })

  it('rechaza un identificador inválido sin consultar la API', async () => {
    const fetchMock = vi.fn(fakeApi([]))
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<ReschedulePage />, {
      route: '/panel/turnos/abc/reprogramar',
      path: '/panel/turnos/:turnoId/reprogramar',
    })

    expect(screen.getByRole('alert')).toHaveTextContent('El identificador del turno no es válido.')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
