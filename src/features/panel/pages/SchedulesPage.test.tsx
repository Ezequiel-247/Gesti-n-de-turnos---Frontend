import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithProviders } from '../../../test/render'
import { removeBreak, sortSchedules, upsertBreak, weekSummary } from '../schedules/model/schedules'
import { SchedulesPage } from './SchedulesPage'

const MARTES = {
  id: 1,
  profesional_id: 3,
  dia_semana: 2,
  hora_inicio: '09:00',
  hora_fin: '21:00',
  descansos: [{ id: 5, hora_inicio: '13:00', hora_fin: '14:00' }],
}
const LUNES = { ...MARTES, id: 2, dia_semana: 1, descansos: [] }

const LUCIA = { id: 3, nombre: 'Lucía', activo: true, servicios: [] }
const MARTIN = { id: 4, nombre: 'Martín', activo: true, servicios: [] }
const DE_MARTIN = {
  ...MARTES,
  id: 9,
  profesional_id: 4,
  dia_semana: 3,
  hora_inicio: '10:00',
  hora_fin: '18:00',
  descansos: [],
}

const base = [
  { path: '/api/panel/horarios/', body: { horarios: [MARTES] } },
  { path: '/api/panel/profesionales/', body: { profesionales: [LUCIA] } },
  { path: '/api/panel/csrf/', body: {} },
]

function day(name: string) {
  return screen.getByRole('heading', { name }).closest('section') as HTMLElement
}

describe('modelo de horarios', () => {
  it('ordena por día y resume la semana', () => {
    expect(sortSchedules([MARTES, LUNES]).map((s) => s.id)).toEqual([2, 1])
    expect(weekSummary([MARTES, LUNES])).toEqual({ schedules: 2, openDays: 2, breaks: 1 })
  })

  it('agrega, reemplaza y quita descansos dentro de su franja', () => {
    const agregado = upsertBreak([MARTES], { id: 6, horario_id: 1, hora_inicio: '11:00', hora_fin: '11:15' })
    expect(agregado[0].descansos.map((d) => d.id)).toEqual([6, 5])
    expect(removeBreak(agregado, 5)[0].descansos.map((d) => d.id)).toEqual([6])
  })
})

describe('SchedulesPage', () => {
  beforeEach(() => {
    document.cookie = 'csrftoken=token'
  })

  it('muestra los días sin atención y agrega una franja', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([...base, { method: 'POST', path: '/api/panel/horarios/', status: 201, body: { horario: LUNES } }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<SchedulesPage />)

    await screen.findByText('09:00–21:00')
    expect(within(day('Lunes')).getByText('Cerrado')).toBeInTheDocument()
    await user.click(within(day('Lunes')).getByRole('button', { name: 'Agregar franja el lunes' }))
    await user.click(screen.getByRole('button', { name: 'Guardar horario' }))

    expect(await within(day('Lunes')).findByText(/1 franja/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Agregar franja' })).not.toBeInTheDocument()
  })

  it('valida el intervalo sin llamar a la API', async () => {
    const fetchMock = vi.fn(fakeApi(base))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<SchedulesPage />)

    await screen.findByText('09:00–21:00')
    await user.click(screen.getByRole('button', { name: 'Agregar franja' }))
    const hasta = screen.getByLabelText('Hasta')
    await user.clear(hasta)
    await user.type(hasta, '08:00')
    await user.click(screen.getByRole('button', { name: 'Guardar horario' }))

    expect(screen.getByRole('alert')).toHaveTextContent('La hora de fin debe ser posterior al inicio.')
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('quita un descanso', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApi([...base, { method: 'DELETE', path: '/api/panel/descansos/5/', status: 204, body: null }]),
    )
    const user = userEvent.setup()
    renderWithProviders(<SchedulesPage />)

    await screen.findByText('Descanso 13:00–14:00')
    await user.click(screen.getByRole('button', { name: /Editar franja del martes/ }))
    const panel = screen.getByRole('dialog', { name: 'Editar franja' })
    await user.click(within(panel).getByRole('button', { name: 'Quitar descanso' }))
    const question = await screen.findByRole('alertdialog', { name: '¿Quitar este descanso?' })
    await user.click(within(question).getByRole('button', { name: 'Sí, quitar' }))

    expect(await within(panel).findByText('Sin descansos')).toBeInTheDocument()
    expect(screen.queryByText('Descanso 13:00–14:00')).not.toBeInTheDocument()
  })

  it('muestra la semana de cada profesional y le asigna las franjas nuevas', async () => {
    const fetchMock = vi.fn(
      fakeApi([
        { path: '/api/panel/horarios/', body: { horarios: [MARTES, DE_MARTIN] } },
        { path: '/api/panel/profesionales/', body: { profesionales: [LUCIA, MARTIN] } },
        { path: '/api/panel/csrf/', body: {} },
        {
          method: 'POST',
          path: '/api/panel/horarios/',
          status: 201,
          body: { horario: { ...LUNES, profesional_id: 4 } },
        },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderWithProviders(<SchedulesPage />)

    await screen.findByText('09:00–21:00')
    expect(screen.queryByText('10:00–18:00')).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: /Martín/ }))
    expect(screen.getByText('10:00–18:00')).toBeInTheDocument()
    expect(screen.queryByText('09:00–21:00')).not.toBeInTheDocument()

    await user.click(within(day('Lunes')).getByRole('button', { name: 'Agregar franja el lunes' }))
    await user.click(screen.getByRole('button', { name: 'Guardar horario' }))

    expect(await within(day('Lunes')).findByText(/1 franja/)).toBeInTheDocument()
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST' && i.body) ?? []
    expect(JSON.parse(String(init?.body))).toMatchObject({ profesional: 4, dia_semana: 1 })
  })
})
