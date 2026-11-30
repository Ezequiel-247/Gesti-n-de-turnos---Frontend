import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { PublicBookingPage } from './PublicBookingPage'

const SERVICES = {
  negocio: {
    nombre: 'Peluquería Demo',
    rubro: 'Peluquería',
    telefono: '',
    direccion: 'Av. de Mayo 1234',
    email: '',
    alias: '',
    plazo_cancelacion_horas: 24,
    intervalo_inicios_minutos: 30,
  },
  servicios: [
    {
      id: 1,
      nombre: 'Corte',
      duracion_minutos: 30,
      precio: '8000.00',
      modalidad_sena: 'sin_sena',
      modalidad_sena_label: 'Sin seña',
      monto_sena: '0.00',
      activo: true,
    },
  ],
  profesionales: [{ id: 3, nombre: 'Lucía', servicios: [1] }],
}
const DAYS = {
  servicio_id: 1,
  profesional_id: null,
  dias: [
    { fecha: '2026-10-19', completo: true },
    { fecha: '2026-10-20', completo: false },
  ],
}
const TIMES = { servicio_id: 1, fecha: '2026-10-20', horarios: ['09:00', '15:30'] }
const TURN = {
  id: 7,
  fecha: '2026-10-20',
  hora_inicio: '09:00',
  hora_fin: '09:30',
  estado: 'confirmado',
  servicio: { id: 1, nombre: 'Corte' },
  profesional: { id: 3, nombre: 'Lucía' },
  precio_cobrado: '8000.00',
  monto_sena: '0.00',
  sena_recibida: false,
  servicio_pagado: false,
  saldo_pendiente: '8000.00',
  comprobante_adjunto: false,
  estado_comprobante: '',
}

const routes = [
  { path: '/api/publico/servicios/', body: SERVICES },
  { path: '/api/publico/disponibilidad/dias/', body: DAYS },
  { path: '/api/publico/disponibilidad/', body: TIMES },
  { path: '/api/panel/csrf/', body: {} },
]

async function chooseService(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('radio', { name: /Corte/ }))
  await user.click(screen.getByRole('button', { name: /Elegir día y horario/ }))
}

async function chooseNineAndContinue(user: ReturnType<typeof userEvent.setup>) {
  await chooseService(user)
  await user.click(await screen.findByRole('button', { name: /09:00/ }))
  await user.click(screen.getByRole('button', { name: /^Continuar/ }))
}

async function fillCustomer(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.type(screen.getByLabelText('Apellido'), 'Pérez')
  await user.type(screen.getByLabelText('Teléfono'), '1122334455')
  await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com')
  await user.click(screen.getByRole('button', { name: /Revisar reserva/ }))
}

describe('PublicBookingPage', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('muestra el calendario recién después de elegir el servicio y lo pide para ese servicio', async () => {
    const fetchMock = vi.fn(fakeApi(routes))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<PublicBookingPage />)

    expect(await screen.findByText('La disponibilidad depende del servicio')).toBeInTheDocument()
    expect(screen.queryByText('Turnos de la mañana')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Elegir día y horario/ })).toBeDisabled()
    await chooseService(user)

    expect(await screen.findByText('Turnos de la mañana')).toBeInTheDocument()
    expect(screen.getByText('Turnos de la tarde')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sin turnos/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /^Continuar/ })).toBeDisabled()
    const pedidoDias = fetchMock.mock.calls.map(([url]) => String(url)).find((url) => url.includes('/dias/'))
    expect(pedidoDias).toContain('servicio_id=1')
  })

  it('reserva y muestra el código de acceso', async () => {
    const reserva = {
      turno: TURN,
      codigo_cancelacion: 'codigo-123',
      calendario_url: 'https://x/ics',
      whatsapp_url: null,
    }
    vi.stubGlobal(
      'fetch',
      fakeApi([...routes, { method: 'POST', path: '/api/publico/reservas/', status: 201, body: reserva }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<PublicBookingPage />)

    await chooseNineAndContinue(user)
    await fillCustomer(user)
    expect(screen.getByRole('heading', { name: 'Revisá tu reserva' })).toBeInTheDocument()
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText('ana@example.com')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByText('Guardá el enlace de tu reserva')).toBeInTheDocument()
    expect(screen.getAllByText('Av. de Mayo 1234')).toHaveLength(2) // ubicación y pie
    expect(screen.getByRole('link', { name: /Ver mi reserva/ })).toHaveAttribute('href', '/turnos/codigo-123/cancelar')
    expect(screen.getByRole('heading', { name: '¡Listo, Ana! Tu turno está confirmado' })).toBeInTheDocument()
  })

  it('reservar otro turno vuelve al inicio y conserva teléfono y correo', async () => {
    const reserva = {
      turno: TURN,
      codigo_cancelacion: 'codigo-123',
      calendario_url: 'https://x/ics',
      whatsapp_url: null,
    }
    vi.stubGlobal(
      'fetch',
      fakeApi([...routes, { method: 'POST', path: '/api/publico/reservas/', status: 201, body: reserva }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<PublicBookingPage />)

    await chooseNineAndContinue(user)
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))
    await user.click(await screen.findByRole('button', { name: /Reservar otro turno/ }))
    await chooseNineAndContinue(user)

    expect(screen.getByLabelText('Nombre')).toHaveValue('')
    expect(screen.getByLabelText('Teléfono')).toHaveValue('1122334455')
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@example.com')
  })

  it('con equipo pregunta con quién y usa la agenda de ese profesional', async () => {
    const equipo = {
      ...SERVICES,
      profesionales: [
        { id: 3, nombre: 'Lucía Pérez', servicios: [1] },
        { id: 4, nombre: 'Martín Gómez', servicios: [1] },
      ],
    }
    const reserva = {
      turno: TURN,
      codigo_cancelacion: 'codigo-123',
      calendario_url: 'https://x/ics',
      whatsapp_url: null,
    }
    const fetchMock = vi.fn(
      fakeApi([
        { path: '/api/publico/servicios/', body: equipo },
        ...routes.filter((route) => route.path !== '/api/publico/servicios/'),
        { method: 'POST', path: '/api/publico/reservas/', status: 201, body: reserva },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<PublicBookingPage />)

    await chooseService(user)
    expect(await screen.findByRole('heading', { name: '¿Con quién te querés atender?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Elegir día y horario/ })).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: /Martín Gómez/ }))
    await user.click(screen.getByRole('button', { name: /Elegir día y horario/ }))
    await user.click(await screen.findByRole('button', { name: /09:00/ }))
    await user.click(screen.getByRole('button', { name: /^Continuar/ }))
    await fillCustomer(user)

    expect(screen.getByText('Martín Gómez')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))
    await screen.findByText('Guardá el enlace de tu reserva')
    const urls = fetchMock.mock.calls.map(([url]) => String(url))
    expect(urls.find((url) => url.includes('/dias/'))).toContain('profesional_id=4')
    expect(urls.find((url) => url.includes('fecha='))).toContain('profesional_id=4')
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST' && i.body) ?? []
    expect(JSON.parse(String(init?.body))).toMatchObject({ profesional: 4 })
  })

  it('si el horario se ocupó vuelve a elegir con horarios actualizados', async () => {
    const ocupado = { error: { code: 'time_unavailable', message: 'Ese horario ya no está disponible.' } }
    vi.stubGlobal(
      'fetch',
      fakeApi([
        ...routes.filter((route) => route.path !== '/api/publico/disponibilidad/'),
        { path: '/api/publico/disponibilidad/', body: TIMES },
        { path: '/api/publico/disponibilidad/', body: { ...TIMES, horarios: ['15:30'] } },
        { method: 'POST', path: '/api/publico/reservas/', status: 409, body: ocupado },
      ]),
    )
    const user = userEvent.setup()
    renderWithProviders(<PublicBookingPage />)

    await chooseNineAndContinue(user)
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByText('Ese horario ya no está disponible.')).toBeInTheDocument()
    const tarde = await screen.findByText('Turnos de la tarde')
    expect(screen.queryByRole('button', { name: /09:00/ })).not.toBeInTheDocument()
    expect(within(tarde.closest('section') as HTMLElement).getByRole('button', { name: /15:30/ })).toBeInTheDocument()
  })

  it('un envío incierto bloquea el reintento', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([...routes, { method: 'POST', path: '/api/publico/reservas/', status: 502, body: {} }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<PublicBookingPage />)

    await chooseNineAndContinue(user)
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByText(/No reenvíes la solicitud/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled()
  })
})
