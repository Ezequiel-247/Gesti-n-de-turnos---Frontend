import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Drawer } from './Drawer'

function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Abrir
      </button>
      {open && (
        <Drawer onClose={() => setOpen(false)} title="Nuevo servicio">
          <input aria-label="Nombre" />
        </Drawer>
      )}
    </>
  )
}

describe('Drawer', () => {
  it('enfoca el primer campo, se cierra con Esc y devuelve el foco', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByRole('dialog', { name: 'Nuevo servicio' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus()
  })

  it('mantiene el foco dentro del panel al tabular', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    await user.tab()
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus()
  })
})
