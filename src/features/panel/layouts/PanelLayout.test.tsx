import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { AgendaPage } from '../pages/AgendaPage'
import { PanelLayout } from './PanelLayout'
import { Route, Routes } from 'react-router-dom'

const USUARIO = { usuario: { id: 1, email: 'duena@example.com', nombre: 'Dueña' } }
const SIN_SESION = { error: { code: 'authentication_required', message: 'Se requiere iniciar sesión.' } }

function renderPanel() {
  return renderWithProviders(
    <Routes>
      <Route element={<PanelLayout />} path="/panel">
        <Route element={<AgendaPage />} path="agenda" />
      </Route>
    </Routes>,
    { route: '/panel/agenda' },
  )
}

describe('PanelLayout', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('sin sesión muestra el ingreso y al iniciar sesión abre el panel', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([
        { path: '/api/panel/sesion/', status: 401, body: SIN_SESION },
        { path: '/api/panel/csrf/', body: {} },
        { method: 'POST', path: '/api/panel/sesion/', body: USUARIO },
        { path: '/api/panel/turnos/', body: { turnos: [] } },
      ]),
    )
    const user = userEvent.setup()
    renderPanel()

    await user.type(await screen.findByLabelText('Email'), 'duena@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'clave')
    await user.click(screen.getByRole('button', { name: 'Ingresar al panel' }))

    expect(await screen.findByText('duena@example.com')).toBeInTheDocument()
    expect(await screen.findByText('No hay turnos para este día')).toBeInTheDocument()
  })

  it('si la sesión vence mientras se usa, vuelve al ingreso', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([
        { path: '/api/panel/sesion/', body: USUARIO },
        { path: '/api/panel/turnos/', status: 401, body: SIN_SESION },
      ]),
    )
    renderPanel()

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })
})
