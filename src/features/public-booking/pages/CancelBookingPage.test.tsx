import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TurnDetails } from '../../../shared/types/contracts'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { acceptsReceipt, receiptFileProblem } from '../model/receipt'
import { CancelBookingPage } from './CancelBookingPage'

const TURNO: TurnDetails = {
  id: 7,
  fecha: '2026-10-20',
  hora_inicio: '10:00',
  hora_fin: '12:00',
  estado: 'pendiente',
  servicio: { id: 2, nombre: 'Coloración' },
  profesional: { id: 3, nombre: 'Lucía' },
  precio_cobrado: '42000.00',
  monto_sena: '10000.00',
  sena_recibida: false,
  servicio_pagado: false,
  saldo_pendiente: '42000.00',
  comprobante_adjunto: false,
  estado_comprobante: '',
}

const RUTA = { route: '/turnos/codigo-123/cancelar', path: '/turnos/:codigo/cancelar' }

function archivo(nombre: string, bytes: number) {
  return new File([new Uint8Array(bytes)], nombre)
}

describe('comprobante de seña', () => {
  it('valida extensión y tamaño antes de enviarlo', () => {
    expect(receiptFileProblem(undefined)).toBe('Elegí un archivo para adjuntar.')
    expect(receiptFileProblem(archivo('pago.gif', 10))).toBe('El comprobante debe ser PDF, JPG/JPEG o PNG.')
    expect(receiptFileProblem(archivo('pago.PDF', 0))).toBe('El archivo debe pesar más de 0 y hasta 10 MB.')
    expect(receiptFileProblem(archivo('pago.jpeg', 10))).toBe('')
  })

  it('solo se pide mientras el turno espera la seña', () => {
    expect(acceptsReceipt(TURNO)).toBe(true)
    expect(acceptsReceipt({ ...TURNO, sena_recibida: true })).toBe(false)
    expect(acceptsReceipt({ ...TURNO, estado: 'cancelado' })).toBe(false)
  })
})

describe('CancelBookingPage', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('fuera de plazo muestra los medios de contacto del negocio', async () => {
    const fueraDePlazo = {
      error: { code: 'time_unavailable', message: 'El plazo para cancelar este turno ya pasó.' },
      contacto: { telefono: '+5491112345678', email: 'hola@example.com' },
    }
    vi.stubGlobal(
      'fetch',
      fakeApi([
        { path: '/api/publico/turnos/codigo-123/', body: { turno: TURNO } },
        { path: '/api/panel/csrf/', body: {} },
        { method: 'POST', path: '/api/publico/turnos/codigo-123/cancelacion/', status: 409, body: fueraDePlazo },
      ]),
    )
    const user = userEvent.setup()
    renderWithProviders(<CancelBookingPage />, RUTA)

    expect(await screen.findByText('$ 42.000,00')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancelar mi turno' }))

    expect(await screen.findByText('El plazo para cancelar este turno ya pasó.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Llamar al negocio' })).toHaveAttribute('href', 'tel:+5491112345678')
  })

  it('cancela y lo informa', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([
        { path: '/api/publico/turnos/codigo-123/', body: { turno: TURNO } },
        { path: '/api/panel/csrf/', body: {} },
        {
          method: 'POST',
          path: '/api/publico/turnos/codigo-123/cancelacion/',
          body: { detail: 'ok', turno: { ...TURNO, estado: 'cancelado' } },
        },
      ]),
    )
    const user = userEvent.setup()
    renderWithProviders(<CancelBookingPage />, RUTA)

    await user.click(await screen.findByRole('button', { name: 'Cancelar mi turno' }))

    expect(await screen.findByRole('heading', { name: 'Tu turno fue cancelado' })).toBeInTheDocument()
    expect(screen.queryByText('Adjuntá el comprobante de la seña')).not.toBeInTheDocument()
  })
})
