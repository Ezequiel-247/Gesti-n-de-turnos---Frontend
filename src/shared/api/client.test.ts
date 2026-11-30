import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from './client'
import { ApiError } from './errors'

function jsonResponse(body: unknown, status: number, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), { status, headers })
}

describe('apiFetch', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    document.cookie = 'csrftoken=token-de-prueba'
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    fetchMock.mockReset()
  })

  it('convierte el error del contrato con código, campos y Retry-After', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { error: { code: 'rate_limited', message: 'Esperá.', fields: { email: ['x'] } } },
        429,
        { 'Retry-After': '30' },
      ),
    )

    const error = await apiFetch('/api/publico/servicios/').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 429,
      code: 'rate_limited',
      message: 'Esperá.',
      fields: { email: ['x'] },
      retryAfter: 30,
    })
  })

  it('lee el contacto de una cancelación fuera de plazo', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: { code: 'time_unavailable', message: 'Fuera de plazo.' },
          contacto: { telefono: '+5491100000000', email: 'local@example.com' },
        },
        409,
      ),
    )

    const error = await apiFetch('/api/x/').catch((e: unknown) => e)

    expect(error).toMatchObject({
      contact: { telefono: '+5491100000000', email: 'local@example.com' },
    })
  })

  it('usa un mensaje genérico si la respuesta no es JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>caído</html>', { status: 502 }))

    const error = await apiFetch('/api/x/').catch((e: unknown) => e)

    expect(error).toMatchObject({
      status: 502,
      code: undefined,
      message: 'La solicitud falló (502).',
      retryAfter: undefined,
    })
  })

  it('pide el token CSRF antes de escribir y lo envía', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }, 201))

    await apiFetch('/api/panel/turnos/', { method: 'POST', json: { a: 1 } })

    const [csrfUrl] = fetchMock.mock.calls[0]
    const [, init] = fetchMock.mock.calls[1]
    const headers = new Headers(init?.headers)
    expect(csrfUrl).toBe('/api/panel/csrf/')
    expect(headers.get('X-CSRFToken')).toBe('token-de-prueba')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init?.credentials).toBe('include')
  })
})
