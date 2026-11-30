import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api/errors'
import type { PanelSessionResponse, SignInInput } from '../../../shared/types/contracts'
import { getPanelSession, signIn, signOut } from '../api/session.api'

export type PanelUser = PanelSessionResponse['usuario']

export const SESSION_KEY = ['panel', 'session'] as const

/** El panel respondió que no hay sesión iniciada. */
export function isUnauthenticated(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

/** Usuario del panel, o `null` si no hay sesión (401). */
async function currentUser(): Promise<PanelUser | null> {
  let user: PanelUser | null = null
  try {
    user = (await getPanelSession()).usuario
  } catch (error) {
    if (!isUnauthenticated(error)) throw error
  }
  return user
}

/** Sesión del panel con las acciones para iniciarla y cerrarla. */
export function usePanelSession() {
  const queryClient = useQueryClient()
  const session = useQuery({ queryKey: SESSION_KEY, queryFn: currentUser })
  const setUser = (user: PanelUser | null) => queryClient.setQueryData(SESSION_KEY, user)

  const login = useMutation({
    mutationFn: (input: SignInInput) => signIn(input),
    onSuccess: ({ usuario }) => setUser(usuario),
  })
  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['panel'], predicate: (query) => query.queryKey[1] !== 'session' })
      setUser(null)
    },
  })

  return { session, login, logout }
}
