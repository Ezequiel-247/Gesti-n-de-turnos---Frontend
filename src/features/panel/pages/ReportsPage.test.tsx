import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { isValidPeriod } from '../reports/period'
import { ReportsPage } from './ReportsPage'

const REPORTE = {
  fecha: '2026-10-19',
  cantidad_turnos: 6,
  atendidos: 4,
  cancelados: 1,
  senas_cobradas: '15000.00',
  total_dia: '48000.00',
}

describe('ReportsPage', () => {
  it('valida el período de exportación', () => {
    expect(isValidPeriod('2026-10-01', '2026-10-31')).toBe(true)
    expect(isValidPeriod('2026-10-31', '2026-10-01')).toBe(false)
    expect(isValidPeriod('', '2026-10-01')).toBe(false)
  })

  it('muestra las métricas del día y deshabilita un rango inválido', async () => {
    vi.stubGlobal('fetch', fakeApi([{ path: '/api/panel/reportes/diario/', body: { reporte: REPORTE } }]))
    const user = userEvent.setup()
    renderWithProviders(<ReportsPage />)

    expect(await screen.findByText('$ 48.000,00')).toBeInTheDocument()
    expect(screen.getByText('$ 15.000,00')).toBeInTheDocument()
    const desde = screen.getByLabelText('Desde')
    await user.clear(desde)
    await user.type(desde, '2099-01-01')
    expect(screen.getByRole('button', { name: 'Descargar .xlsx' })).toBeDisabled()
  })
})
