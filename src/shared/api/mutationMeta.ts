import type { MutationMeta } from '@tanstack/react-query'

/** Texto del aviso de éxito, armado con la respuesta y lo que se envió. */
type SuccessMessage = (data: unknown, variables: unknown) => string

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Si está, al terminar bien la escritura se muestra un aviso con este texto. */
      success?: SuccessMessage
    }
  }
}

/**
 * `meta` de una mutación que avisa cuando sale bien. Tipa el mensaje con los
 * datos de esa mutación; el cliente de consultas lo muestra (ver `queryClient`).
 */
export function successToast<TData, TVariables>(message: (data: TData, variables: TVariables) => string): MutationMeta {
  return { success: message as SuccessMessage }
}
