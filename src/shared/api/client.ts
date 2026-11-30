import { ApiError, ApiProtocolError, type ApiErrorOptions } from './errors'

type ApiRequestInit = Omit<RequestInit, 'body'> & {
  body?: BodyInit | null
  json?: unknown
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
const unsafeMethods = new Set(['DELETE', 'PATCH', 'POST', 'PUT'])

function apiUrl(path: string): string {
  return `${apiBaseUrl}${path}`
}

function readCsrfCookie(): string | undefined {
  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith('csrftoken='))

  return cookie ? decodeURIComponent(cookie.slice('csrftoken='.length)) : undefined
}

type JsonObject = Record<string, unknown>

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null
}

function stringField(source: JsonObject | undefined, key: string): string | undefined {
  const value = source?.[key]
  return typeof value === 'string' ? value : undefined
}

/** Cuerpo JSON de la respuesta, o undefined si está vacío o no es JSON. */
async function readJsonBody(response: Response): Promise<unknown> {
  const text = await response.text()
  let payload: unknown
  try {
    payload = text ? JSON.parse(text) : undefined
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  }
  return payload
}

/** `{"error": {...}}` del contrato (sección 1). */
function readErrorDetail(payload: unknown): JsonObject | undefined {
  const detail = isObject(payload) ? payload.error : undefined
  return isObject(detail) ? detail : undefined
}

/** `contacto` que acompaña a una cancelación fuera de plazo. */
function readContact(payload: unknown): ApiErrorOptions['contact'] {
  const contact = isObject(payload) && isObject(payload.contacto) ? payload.contacto : undefined
  const telefono = stringField(contact, 'telefono')
  const email = stringField(contact, 'email')
  return telefono !== undefined && email !== undefined ? { telefono, email } : undefined
}

/** Segundos de `Retry-After`, si es un número válido. */
function readRetryAfter(response: Response): number | undefined {
  const seconds = Number(response.headers.get('Retry-After') ?? Number.NaN)
  return Number.isFinite(seconds) ? seconds : undefined
}

async function toApiError(response: Response): Promise<ApiError> {
  const payload = await readJsonBody(response)
  const detail = readErrorDetail(payload)
  const message =
    stringField(detail, 'message') ?? `La solicitud falló (${response.status}).`

  return new ApiError(message, {
    status: response.status,
    code: stringField(detail, 'code'),
    fields: detail?.fields,
    retryAfter: readRetryAfter(response),
    contact: readContact(payload),
  })
}

async function ensureCsrfToken(): Promise<string> {
  const response = await fetch(apiUrl('/api/panel/csrf/'), {
    method: 'GET',
    credentials: 'include',
  })

  if (!response.ok) {
    throw await toApiError(response)
  }

  const token = readCsrfCookie()
  if (!token) {
    throw new ApiProtocolError(
      'La API respondió, pero no configuró la cookie CSRF necesaria para escribir.',
    )
  }

  return token
}

export async function apiFetch(
  path: string,
  options: ApiRequestInit = {},
): Promise<Response> {
  const { json, ...requestOptions } = options
  const method = (requestOptions.method ?? 'GET').toUpperCase()
  const headers = new Headers(requestOptions.headers)
  let body = requestOptions.body

  if (json !== undefined) {
    headers.set('Content-Type', 'application/json')
    const serialized = JSON.stringify(json)
    if (serialized === undefined) {
      throw new TypeError('El cuerpo JSON no se pudo serializar.')
    }
    body = serialized
  }

  if (unsafeMethods.has(method)) {
    headers.set('X-CSRFToken', await ensureCsrfToken())
  }

  const response = await fetch(apiUrl(path), {
    ...requestOptions,
    method,
    headers,
    body,
    credentials: 'include',
  })

  if (!response.ok) {
    throw await toApiError(response)
  }

  return response
}

export async function apiJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ApiProtocolError('La API devolvió una respuesta JSON inválida.', {
        cause: error,
      })
    }
    throw error
  }
}
