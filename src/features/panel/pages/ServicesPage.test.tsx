import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { ServicesPage } from './ServicesPage'

const CORTE = {
  id: 1,
  nombre: 'Corte',
  duracion_minutos: 30,
  precio: '8000.00',
  modalidad_sena: 'sin_sena',
  modalidad_sena_label: 'Sin seña',
  monto_sena: '0.00',
  activo: true,
}

const base = [
  { path: '/api/panel/servicios/', body: { servicios: [CORTE] } },
  { path: '/api/panel/csrf/', body: {} },
]

function card(name: string) {
  return screen.getByText(name, { selector: 'li strong' }).closest('li') as HTMLElement
}

describe('ServicesPage', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('crea un servicio y lo suma al catálogo en orden', async () => {
    const barba = { ...CORTE, id: 2, nombre: 'Barba', precio: '2000.00' }
    const fetchMock = vi.fn(
      fakeApi([...base, { method: 'POST', path: '/api/panel/servicios/', status: 201, body: { servicio: barba } }]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<ServicesPage />)

    await screen.findByText('Corte', { selector: 'li strong' })
    await user.click(screen.getByRole('button', { name: /Nuevo servicio/ }))
    await user.type(screen.getByLabelText(/Nombre del servicio/), 'Barba')
    await user.type(screen.getByLabelText(/Precio/), '2.000')
    expect(screen.getByText('$ 2.000,00')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Crear servicio' }))

    const nombres = await screen.findAllByText(/^(Barba|Corte)$/, { selector: 'li strong' })
    expect(nombres.map((n) => n.textContent)).toEqual(['Barba', 'Corte'])
    expect(screen.queryByRole('heading', { name: 'Crear servicio' })).not.toBeInTheDocument()
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST' && i.body) ?? []
    expect(JSON.parse(String(init?.body))).toMatchObject({ nombre: 'Barba', precio: '2000' })
  })

  it('avisa del servicio que nadie hace y lo asigna desde su panel', async () => {
    const lucia = { id: 3, nombre: 'Lucía', activo: true, servicios: [] as number[] }
    const martin = { id: 4, nombre: 'Martín', activo: true, servicios: [] as number[] }
    const franja = (profesional_id: number) => ({
      id: profesional_id,
      profesional_id,
      dia_semana: 1,
      hora_inicio: '09:00',
      hora_fin: '18:00',
      descansos: [],
    })
    const fetchMock = vi.fn(
      fakeApi([
        ...base,
        { path: '/api/panel/profesionales/', body: { profesionales: [lucia, martin] } },
        { path: '/api/panel/horarios/', body: { horarios: [franja(3), franja(4)] } },
        { method: 'PATCH', path: '/api/panel/servicios/1/', body: { servicio: CORTE } },
        { method: 'PATCH', path: '/api/panel/profesionales/3/', body: { profesional: { ...lucia, servicios: [1] } } },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<ServicesPage />)

    expect(
      await screen.findByText(/"Corte" está visible pero ningún profesional con horarios lo hace/),
    ).toBeInTheDocument()
    expect(within(card('Corte')).getByText('Sin profesional')).toBeInTheDocument()

    await user.click(within(card('Corte')).getByRole('button', { name: 'Editar Corte' }))
    const panel = screen.getByRole('dialog', { name: 'Editar servicio' })
    expect(within(panel).getByText(/Sin nadie asignado/)).toBeInTheDocument()
    await user.click(within(panel).getByRole('checkbox', { name: /Lucía/ }))
    await user.click(within(panel).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Corte', { selector: 'li strong' })).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.queryByText('Sin profesional')).not.toBeInTheDocument())
    const [, init] = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/profesionales/3/')) ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ servicios: [1] })
  })

  it('oculta un servicio y actualiza los contadores', async () => {
    const oculto = { ...CORTE, activo: false }
    vi.stubGlobal(
      'fetch',
      fakeApi([...base, { method: 'PATCH', path: '/api/panel/servicios/1/', body: { servicio: oculto } }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<ServicesPage />)

    await screen.findByText('Corte', { selector: 'li strong' })
    await user.click(within(card('Corte')).getByRole('switch', { name: 'Ocultar Corte' }))

    expect(await within(card('Corte')).findByRole('switch', { name: 'Publicar Corte' })).toBeInTheDocument()
    expect(within(card('Corte')).getByText('Oculto')).toBeInTheDocument()
  })

  it('muestra el motivo si la API no permite eliminar', async () => {
    const conTurnos = {
      error: { code: 'conflict', message: 'No se puede eliminar un servicio con turnos asociados; desactivalo.' },
    }
    vi.stubGlobal(
      'fetch',
      fakeApi([...base, { method: 'DELETE', path: '/api/panel/servicios/1/', status: 409, body: conTurnos }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<ServicesPage />)

    await screen.findByText('Corte', { selector: 'li strong' })
    await user.click(within(card('Corte')).getByRole('button', { name: 'Eliminar Corte' }))
    const question = await screen.findByRole('alertdialog', { name: '¿Eliminar "Corte"?' })
    await user.click(within(question).getByRole('button', { name: 'Sí, eliminar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('servicio con turnos asociados')
    expect(card('Corte')).toBeInTheDocument()
  })
})
