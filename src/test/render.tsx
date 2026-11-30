import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { createQueryClient } from '../app/queryClient'
import { ConfirmProvider } from '../shared/ui/ConfirmDialog'

/** Muestra la ruta actual para comprobar navegaciones. */
function CurrentLocation() {
  return <output aria-label="ruta actual">{useLocation().pathname}</output>
}

/**
 * Renderiza con un cliente de consultas nuevo y sin reintentos. Con `path`,
 * la pantalla se monta en esa ruta (con parámetros) y cualquier otra muestra
 * solo la ruta actual.
 */
export function renderWithProviders(ui: ReactElement, { route = '/', path = '' } = {}) {
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const content = path ? (
    <Routes>
      <Route element={ui} path={path} />
      <Route element={<CurrentLocation />} path="*" />
    </Routes>
  ) : (
    ui
  )
  return render(
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[route]}>{content}</MemoryRouter>
      </ConfirmProvider>
    </QueryClientProvider>,
  )
}

/** `query`: texto que debe aparecer en los parámetros, para distinguir pedidos a la misma ruta. */
type Route = { method?: string; path: string; query?: string; status?: number; body: unknown }

/**
 * `fetch` simulado por ruta. Las respuestas se consumen en orden cuando una
 * ruta aparece varias veces; la última se repite.
 */
export function fakeApi(routes: Route[]): typeof fetch {
  const pending = [...routes]
  return async (input, init) => {
    const url = new URL(String(input), 'http://localhost')
    const method = (init?.method ?? 'GET').toUpperCase()
    const sameEndpoint = (route: Route) => (route.method ?? 'GET') === method && url.pathname === route.path
    const matches = (route: Route) => sameEndpoint(route) && url.search.includes(route.query ?? '')
    const index = pending.findIndex(matches)
    const route = pending.filter(matches).length > 1 ? pending.splice(index, 1)[0] : pending[index]
    if (!route) {
      throw new Error(`Ruta no simulada: ${method} ${url.pathname}`)
    }
    const status = route.status ?? 200
    const body = status === 204 ? null : JSON.stringify(route.body)
    return new Response(body, { status })
  }
}
