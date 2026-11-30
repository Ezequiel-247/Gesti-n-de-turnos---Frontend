export interface ApiErrorOptions {
  status: number
  code?: string
  fields?: unknown
  retryAfter?: number
  contact?: { telefono: string; email: string }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string | undefined
  readonly fields: unknown
  readonly retryAfter: number | undefined
  readonly contact: { telefono: string; email: string } | undefined

  constructor(message: string, options: ApiErrorOptions) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    this.fields = options.fields
    this.retryAfter = options.retryAfter
    this.contact = options.contact
  }
}

export class ApiProtocolError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ApiProtocolError'
  }
}

/** Mensaje para mostrar: el de la API o el error, o `fallback` si no hay. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}
