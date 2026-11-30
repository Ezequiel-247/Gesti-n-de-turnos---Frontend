import { MutationCache, QueryCache, QueryClient, type Query } from '@tanstack/react-query'
import { ApiError } from '../shared/api/errors'
import '../shared/api/mutationMeta'
import { showToast } from '../shared/ui/toast'

const MAX_RETRIES = 2
const PANEL_SESSION_KEY = ['panel', 'session'] as const

/**
 * Reintenta solo fallas transitorias: red o error del servidor.
 * Un 4xx es una respuesta definitiva de la API y no cambia al repetirla.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  const isClientError = error instanceof ApiError && error.status < 500
  return !isClientError && failureCount < MAX_RETRIES
}

/** Una consulta del panel recibió 401: la sesión venció o se cerró. */
export function sessionExpired(error: unknown, query: Query<unknown, unknown, unknown>): boolean {
  const isPanelQuery = query.queryKey[0] === 'panel'
  return isPanelQuery && error instanceof ApiError && error.status === 401
}

/** Crea el cliente de consultas de la aplicación. */
export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      // Si la sesión vence, el panel vuelve a mostrar el inicio de sesión.
      onError: (error, query) => {
        if (sessionExpired(error, query)) client.setQueryData(PANEL_SESSION_KEY, null)
      },
    }),
    // Las escrituras con `meta.success` avisan al terminar bien (ver `successToast`).
    mutationCache: new MutationCache({
      onSuccess: (data, variables, _context, mutation) => {
        const message = mutation.meta?.success?.(data, variables)
        if (message) showToast(message)
      },
    }),
    defaultOptions: {
      queries: { retry: shouldRetry, refetchOnWindowFocus: false },
      // El contrato prohíbe reenviar escrituras con resultado incierto.
      mutations: { retry: false },
    },
  })
  return client
}
