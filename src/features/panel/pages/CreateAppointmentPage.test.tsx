import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { CreateAppointmentPage } from './CreateAppointmentPage'

const COLORACION = {
  id: 2,
  nombre: 'Coloración',
  duracion_minutos: 120,
  precio: '42000.00',
  modalidad_sena: 'opcional',
  modalidad_sena_label: 'Seña opcional',
  monto_sena: '10000.00',
  activo: true,
}
const NEGOCIO = { nombre: 'Peluquería Demo' }
const TURNO = {
  id: 9,
  fecha: '2026-10-20',
  hora_inicio: '10:00',
  hora_fin: '12:00',
  estado: 'pendiente',
  servicio: { id: 2, nombre: 'Coloración' },
  profesional: { id: 3, nombre: 'Lucía' },
  precio_cobrado: '42000.00',
  monto_sena: '15000.00',
  sena_recibida: false,
  servicio_pagado: false,
  saldo_pendiente: '42000.00',
  comprobante_adjunto: false,
  estado_comprobante: '',
}

function api(profesionales: unknown[]) {
  return vi.fn(
    fakeApi([
      { path: '/api/publico/servicios/', body: { negocio: NEGOCIO, servicios: [COLORACION], profesionales } },
      {
        path: '/api/publico/disponibilidad/',
        body: { servicio_id: 2, fecha: '2026-10-20', horarios: ['10:00', '10:30'] },
      },
      { path: '/api/panel/csrf/', body: {} },
      { method: 'POST', path: '/api/panel/turnos/', status: 201, body: { turno: TURNO } },
    ]),
  )
}

function postedBody(fetchMock: ReturnType<typeof api>) {
  const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST' && i.body) ?? []
  return JSON.parse(String(init?.body))
}

async function fillClient(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Nombre/), 'Ana')
  await user.type(screen.getByLabelText(/^Apellido/), 'Pérez')
  await user.type(screen.getByLabelText(/^Teléfono/), '1122334455')
}

describe('CreateAppointmentPage', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('envía la seña opcional elegida y muestra el turno registrado', async () => {
    const fetchMock = api([])
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<CreateAppointmentPage />)

    await screen.findByRole('option', { name: /Coloración/ })
    await user.selectOptions(screen.getByLabelText(/^Servicio/), '2')
    await user.click(await screen.findByRole('button', { name: '10:00' }))
    await user.click(screen.getByRole('checkbox', { name: /Solicitar una seña/ }))
    const importe = screen.getByLabelText(/Importe de la seña/)
    await user.clear(importe)
    await user.type(importe, '15000')
    await fillClient(user)
    await user.click(screen.getByRole('button', { name: 'Crear turno' }))

    expect(await screen.findByText('Listo, quedó guardado.')).toBeInTheDocument()
    expect(screen.getByText('$ 15.000,00')).toBeInTheDocument()
    expect(postedBody(fetchMock)).toMatchObject({
      servicio: '2',
      hora_inicio: '10:00',
      nombre: 'Ana',
      email: '',
      abonar_sena: true,
      monto_sena: '15000',
    })
  })

  it('pide con quién y registra quién pidió el turno', async () => {
    const fetchMock = api([
      { id: 3, nombre: 'Lucía', servicios: [2] },
      { id: 4, nombre: 'Martín', servicios: [2] },
    ])
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<CreateAppointmentPage />)

    await screen.findByRole('option', { name: /Coloración/ })
    await user.selectOptions(screen.getByLabelText(/^Servicio/), '2')
    await user.click(screen.getByRole('button', { name: /Martín/ }))
    await user.type(screen.getByLabelText(/Hora de inicio/), '10:30')
    await fillClient(user)
    await user.click(screen.getByRole('checkbox', { name: /Lo pidió otra persona/ }))
    await user.type(screen.getByLabelText(/Quién lo pidió/), 'Carla')
    await user.click(screen.getByRole('button', { name: 'Crear turno' }))

    await screen.findByText('Listo, quedó guardado.')
    expect(postedBody(fetchMock)).toMatchObject({ profesional: 4, reservado_por: 'Carla', hora_inicio: '10:30' })
  })
})
