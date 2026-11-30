import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TurnDetails } from '../../../shared/types/contracts'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { DEPOSIT_TABS, depositsIn, depositUrgency } from '../deposits/model/deposits'
import { DepositsPage } from './DepositsPage'

function turn(changes: Partial<TurnDetails> = {}): TurnDetails {
  return {
    id: 9,
    fecha: '2026-10-25',
    hora_inicio: '10:00',
    hora_fin: '10:30',
    estado: 'pendiente',
    servicio: { id: 1, nombre: 'Corte' },
    profesional: { id: 3, nombre: 'Lucía' },
    precio_cobrado: '8000.00',
    monto_sena: '3000.00',
    sena_recibida: false,
    servicio_pagado: false,
    saldo_pendiente: '8000.00',
    comprobante_adjunto: true,
    estado_comprobante: 'recibido',
    cliente: { id: 2, nombre: 'Bea', apellido: 'Gómez', telefono: '22', email: '', reservado_por: '' },
    ...changes,
  }
}

const SIN_COMPROBANTE = turn({ id: 10, comprobante_adjunto: false, estado_comprobante: '' })
const VALIDADA = turn({ id: 11, estado: 'confirmado', sena_recibida: true, estado_comprobante: 'validado' })
const RECHAZADA = turn({ id: 12, estado_comprobante: 'rechazado' })
const SIN_SENA = turn({ id: 13, monto_sena: '0.00', comprobante_adjunto: false, estado_comprobante: '' })

describe('pestañas de señas', () => {
  it('reparte cada turno en una sola pestaña', () => {
    const turns = [turn(), SIN_COMPROBANTE, VALIDADA, RECHAZADA, SIN_SENA]
    const ids = DEPOSIT_TABS.map((tab) => depositsIn(turns, tab).map((item) => item.id))
    expect(ids).toEqual([[9], [10], [11], [12]])
  })

  it('marca la urgencia de los turnos que esperan la seña', () => {
    const at = (fecha: string, hora_inicio = '10:00') =>
      depositUrgency(turn({ fecha, hora_inicio }), '2026-10-25', '12:00')
    expect(at('2026-10-24')?.label).toBe('Ya pasó')
    expect(at('2026-10-25')?.label).toBe('Ya pasó')
    expect(at('2026-10-25', '15:00')?.label).toBe('Hoy')
    expect(at('2026-10-26')?.label).toBe('Mañana')
    expect(at('2026-10-30')).toBeUndefined()
    expect(depositUrgency(VALIDADA, '2026-10-25', '12:00')).toBeUndefined()
  })
})

describe('pantalla Señas', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
    URL.createObjectURL = vi.fn(() => 'blob:comprobante')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('abre el comprobante al costado y valida la seña desde ahí', async () => {
    const validado = turn({ estado: 'confirmado', sena_recibida: true, estado_comprobante: 'validado' })
    const api = fakeApi([
      { path: '/api/panel/turnos/', body: { turnos: [turn(), SIN_COMPROBANTE] } },
      { path: '/api/panel/profesionales/', body: { profesionales: [] } },
      { path: '/api/panel/csrf/', body: {} },
      { method: 'POST', path: '/api/panel/turnos/9/', body: { turno: validado } },
    ])
    const png = new Response('img', { status: 200, headers: { 'Content-Type': 'image/png' } })
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
      String(input).endsWith('/comprobante/') ? Promise.resolve(png) : api(input, init),
    )
    const user = userEvent.setup()
    renderWithProviders(<DepositsPage />)

    expect(await screen.findByRole('tab', { name: /Por validar\s*1/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('button', { name: 'Revisar comprobante' }))

    const panel = await screen.findByRole('dialog', { name: 'Comprobante de Bea Gómez' })
    expect(within(panel).getByRole('img', { name: /Comprobante de pago/ })).toHaveAttribute('src', 'blob:comprobante')
    await user.click(within(panel).getByRole('button', { name: 'Validar seña' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText(DEPOSIT_TABS[0].empty)).toBeInTheDocument()
  })

  it('muestra los turnos que esperan comprobante en su pestaña', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([
        { path: '/api/panel/turnos/', body: { turnos: [SIN_COMPROBANTE] } },
        { path: '/api/panel/profesionales/', body: { profesionales: [] } },
      ]),
    )
    const user = userEvent.setup()
    renderWithProviders(<DepositsPage />)

    await user.click(await screen.findByRole('tab', { name: /Sin comprobante/ }))

    expect(screen.getByText('Bea Gómez')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Llamar' })).toHaveAttribute('href', 'tel:22')
  })

  it('cancela desde la tarjeta un turno sin comprobante, después de confirmar', async () => {
    const cancelado = { ...SIN_COMPROBANTE, estado: 'cancelado' }
    const fetchMock = vi.fn(
      fakeApi([
        { path: '/api/panel/turnos/', body: { turnos: [SIN_COMPROBANTE] } },
        { path: '/api/panel/profesionales/', body: { profesionales: [] } },
        { path: '/api/panel/csrf/', body: {} },
        { method: 'POST', path: '/api/panel/turnos/10/', body: { turno: cancelado } },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<DepositsPage />)

    await user.click(await screen.findByRole('tab', { name: /Sin comprobante/ }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    const question = await screen.findByRole('alertdialog', { name: '¿Cancelar este turno?' })
    expect(question).toHaveTextContent('Al cliente no le llega ningún aviso')
    await user.click(within(question).getByRole('button', { name: 'Sí, cancelar turno' }))

    expect(await screen.findByText(DEPOSIT_TABS[1].empty)).toBeInTheDocument()
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST') ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ accion: 'cancelar' })
  })
})
