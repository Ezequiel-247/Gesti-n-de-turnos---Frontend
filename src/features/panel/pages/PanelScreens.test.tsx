import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminProfessional, TurnDetails } from '../../../shared/types/contracts'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { primaryAction, receiptsToReview, upcomingTurns } from '../agenda/model/turns'
import { AgendaPage } from './AgendaPage'
import { ProfessionalsPage } from './ProfessionalsPage'
import { TodayPage } from './TodayPage'

function turn(changes: Partial<TurnDetails> = {}): TurnDetails {
  return {
    id: 7,
    fecha: '2026-10-19',
    hora_inicio: '10:00',
    hora_fin: '10:30',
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
    cliente: { id: 1, nombre: 'Ana', apellido: 'Pérez', telefono: '11', email: '', reservado_por: '' },
    ...changes,
  }
}

const CON_COMPROBANTE = turn({
  id: 9,
  fecha: '2026-10-25',
  estado: 'pendiente',
  monto_sena: '3000.00',
  comprobante_adjunto: true,
  estado_comprobante: 'recibido',
  cliente: { id: 2, nombre: 'Bea', apellido: 'Gómez', telefono: '22', email: '', reservado_por: 'Carla' },
})
const LUCIA: AdminProfessional = { id: 3, nombre: 'Lucía', activo: true, servicios: [1] }
const MARTIN: AdminProfessional = { id: 4, nombre: 'Martín', activo: true, servicios: [1] }

describe('reglas de la pantalla Hoy', () => {
  it('ofrece la acción más probable de cada turno', () => {
    expect(primaryAction(CON_COMPROBANTE)?.label).toBe('Validar seña')
    expect(primaryAction(turn())?.label).toBe('Marcar atendido')
    expect(primaryAction(turn({ estado: 'cancelado' }))).toBeUndefined()
  })

  it('lista los turnos que no terminaron y los comprobantes por revisar', () => {
    const turnos = [turn({ id: 1, hora_inicio: '15:00', hora_fin: '15:30' }), turn({ id: 2, hora_fin: '09:00' })]
    expect(upcomingTurns(turnos, '12:00').map((t) => t.id)).toEqual([1])
    expect(receiptsToReview([turn(), CON_COMPROBANTE]).map((t) => t.id)).toEqual([9])
  })
})

describe('pantallas del panel', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('Hoy muestra los comprobantes por validar aunque el turno sea otro día', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([
        { path: '/api/panel/turnos/', query: 'fecha=', body: { turnos: [turn()] } },
        { path: '/api/panel/turnos/', query: 'estado=pendiente', body: { turnos: [CON_COMPROBANTE] } },
        { path: '/api/panel/turnos/', query: 'estado=confirmado', body: { turnos: [] } },
        { path: '/api/panel/profesionales/', body: { profesionales: [LUCIA] } },
        { path: '/api/publico/servicios/', body: { negocio: null, servicios: [], profesionales: [] } },
        {
          path: '/api/panel/reportes/diario/',
          body: {
            reporte: {
              fecha: '2026-10-19',
              cantidad_turnos: 1,
              atendidos: 0,
              cancelados: 0,
              senas_cobradas: '0.00',
              total_dia: '0.00',
            },
          },
        },
      ]),
    )
    renderWithProviders(<TodayPage />)

    expect(await screen.findByText('Bea Gómez')).toBeInTheDocument()
    expect(screen.getByText('Reservó Carla')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Validar seña' })).toBeInTheDocument()
  })

  it('la Agenda filtra por profesional', async () => {
    const fetchMock = vi.fn(
      fakeApi([
        { path: '/api/panel/turnos/', body: { turnos: [turn()] } },
        { path: '/api/panel/profesionales/', body: { profesionales: [LUCIA, MARTIN] } },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<AgendaPage />)

    await user.click(await screen.findByRole('button', { name: /Martín/ }))

    const urls = fetchMock.mock.calls.map(([url]) => String(url))
    expect(urls.some((url) => url.includes('/api/panel/turnos/') && url.includes('profesional=4'))).toBe(true)
  })

  it('da de alta un profesional con sus servicios', async () => {
    const nuevo: AdminProfessional = { id: 5, nombre: 'Sofía', activo: true, servicios: [1] }
    const fetchMock = vi.fn(
      fakeApi([
        { path: '/api/panel/profesionales/', body: { profesionales: [LUCIA] } },
        { path: '/api/panel/servicios/', body: { servicios: [{ id: 1, nombre: 'Corte' }] } },
        { path: '/api/panel/horarios/', body: { horarios: [] } },
        { path: '/api/panel/csrf/', body: {} },
        { method: 'POST', path: '/api/panel/profesionales/', status: 201, body: { profesional: nuevo } },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<ProfessionalsPage />)

    await user.click(await screen.findByRole('button', { name: /Nuevo profesional/ }))
    await user.type(screen.getByLabelText(/Nombre visible/), 'Sofía')
    await user.click(screen.getByRole('checkbox', { name: 'Corte' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Sofía')).toBeInTheDocument()
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST' && i.body) ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ nombre: 'Sofía', esta_activo: true, servicios: [1] })
  })
})
