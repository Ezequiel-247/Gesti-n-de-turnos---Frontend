import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TurnDetails } from '../../../shared/types/contracts'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { availableActions, depositStatus, previewableType, receiptFileName } from '../agenda/model/turns'
import { AgendaPage } from './AgendaPage'

function turn(changes: Partial<TurnDetails> = {}): TurnDetails {
  return {
    id: 7,
    fecha: '2026-10-19',
    hora_inicio: '10:00',
    hora_fin: '11:30',
    estado: 'pendiente',
    servicio: { id: 1, nombre: 'Coloración' },
    profesional: { id: 3, nombre: 'Lucía' },
    precio_cobrado: '12000.00',
    monto_sena: '3000.00',
    sena_recibida: false,
    servicio_pagado: false,
    saldo_pendiente: '12000.00',
    comprobante_adjunto: true,
    estado_comprobante: 'recibido',
    cliente: {
      id: 1,
      nombre: 'Ana',
      apellido: 'Pérez',
      telefono: '1122334455',
      email: 'ana@example.com',
      reservado_por: '',
    },
    ...changes,
  }
}

describe('reglas de la agenda', () => {
  it('describe la seña con la primera regla que aplica', () => {
    expect(depositStatus(turn({ monto_sena: '0.00' }))).toEqual({ label: 'Sin seña', tone: 'neutral' })
    expect(depositStatus(turn({ sena_recibida: true }))).toEqual({ label: 'Seña validada', tone: 'validated' })
    expect(depositStatus(turn())).toEqual({ label: 'Comprobante recibido', tone: 'review' })
    expect(depositStatus(turn({ estado_comprobante: 'rechazado' })).tone).toBe('rejected')
    expect(depositStatus(turn({ comprobante_adjunto: false, estado_comprobante: '' })).label).toBe(
      'Comprobante pendiente de carga',
    )
  })

  it('ofrece solo las acciones que el estado permite', () => {
    expect(availableActions(turn())).toEqual({ attend: false, previewReceipt: true, reviewReceipt: true, modify: true })
    expect(availableActions(turn({ estado: 'confirmado' })).attend).toBe(true)
    expect(availableActions(turn({ estado: 'atendido' })).modify).toBe(false)
  })

  it('acepta solo comprobantes que el navegador puede mostrar', () => {
    expect(previewableType('image/PNG; charset=binary')).toBe('image/png')
    expect(previewableType('application/zip')).toBeUndefined()
    expect(receiptFileName(7, 'application/pdf')).toBe('comprobante_turno_7.pdf')
  })
})

describe('AgendaPage', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  const base = (turnos: TurnDetails[]) => [
    { path: '/api/panel/turnos/', body: { turnos } },
    { path: '/api/panel/csrf/', body: {} },
  ]

  it('valida la seña y actualiza la tarjeta sin recargar', async () => {
    const validado = turn({ estado: 'confirmado', sena_recibida: true, estado_comprobante: 'validado' })
    vi.stubGlobal(
      'fetch',
      fakeApi([...base([turn()]), { method: 'POST', path: '/api/panel/turnos/7/', body: { turno: validado } }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<AgendaPage />)

    await user.click(await screen.findByRole('button', { name: 'Validar seña' }))

    expect(await screen.findByText('Seña validada')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Marcar atendido' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Validar seña' })).not.toBeInTheDocument()
  })

  it('pide confirmación antes de cancelar', async () => {
    const fetchMock = vi.fn(fakeApi(base([turn()])))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<AgendaPage />)

    await user.click(await screen.findByRole('button', { name: 'Ver detalle' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    const dialog = await screen.findByRole('alertdialog', { name: '¿Cancelar este turno?' })
    await user.click(within(dialog).getByRole('button', { name: 'Volver' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('informa si el comprobante tiene un formato que no se puede mostrar', async () => {
    const zip = new Response('PK', { status: 200, headers: { 'Content-Type': 'application/zip' } })
    const api = fakeApi(base([turn()]))
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
      String(input).endsWith('/comprobante/') ? Promise.resolve(zip) : api(input, init),
    )
    const user = userEvent.setup()
    renderWithProviders(<AgendaPage />)

    await user.click(await screen.findByRole('button', { name: 'Ver detalle' }))
    await user.click(screen.getByRole('button', { name: 'Ver comprobante' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('no se puede previsualizar')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      within(screen.getByText('Ana Pérez').closest('li') as HTMLElement).getByText('Coloración'),
    ).toBeInTheDocument()
  })
})
