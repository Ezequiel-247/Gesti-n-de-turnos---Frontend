import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createQueryClient } from '../../app/queryClient'
import { successToast } from '../api/mutationMeta'
import { showToast } from './toast'
import { Toaster } from './Toaster'

describe('Toaster', () => {
  it('muestra el aviso y se cierra con la X', async () => {
    const user = userEvent.setup()
    render(<Toaster />)

    act(() => showToast('Franja agregada'))
    expect(screen.getByText('Franja agregada')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cerrar aviso' }))
    expect(screen.queryByText('Franja agregada')).not.toBeInTheDocument()
  })

  it('se va solo cuando termina la barra de tiempo', () => {
    const { container } = render(<Toaster />)

    act(() => showToast('Turno creado'))
    // jsdom no implementa AnimationEvent y React escucha el nombre con prefijo.
    const timer = container.querySelector('.toast-timer') as Element
    fireEvent.animationEnd(timer)
    fireEvent(timer, new Event('webkitAnimationEnd', { bubbles: true }))

    expect(screen.queryByText('Turno creado')).not.toBeInTheDocument()
  })

  it('una escritura con meta.success avisa al terminar bien, con sus datos', async () => {
    const client = createQueryClient()
    render(<Toaster />)

    await act(() =>
      client
        .getMutationCache()
        .build(client, {
          mutationFn: async (name: string) => ({ name }),
          meta: successToast(({ name }: { name: string }) => `${name} se sumó al equipo`),
        })
        .execute('Lucía'),
    )

    expect(screen.getByText('Lucía se sumó al equipo')).toBeInTheDocument()
  })
})
