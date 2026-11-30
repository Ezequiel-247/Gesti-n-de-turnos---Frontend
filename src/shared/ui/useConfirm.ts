import { createContext, useContext } from 'react'

/** Lo que se pregunta. `danger` para acciones que borran o cancelan. */
export interface ConfirmRequest {
  title: string
  message?: string
  confirmLabel: string
  tone?: 'danger' | 'brand'
}

export type Confirm = (request: ConfirmRequest) => Promise<boolean>

export const ConfirmContext = createContext<Confirm | null>(null)

/**
 * Pregunta con una ventana propia en lugar de `window.confirm`. Devuelve una
 * promesa: `true` si se confirmó, `false` si se volvió atrás.
 */
export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext)
  if (!confirm) throw new Error('useConfirm necesita un ConfirmProvider más arriba.')
  return confirm
}
