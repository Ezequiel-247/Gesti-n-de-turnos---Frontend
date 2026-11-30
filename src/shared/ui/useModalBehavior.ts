import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex="0"]'

/**
 * Comportamiento de ventana modal: foco inicial, foco atrapado, Esc, scroll
 * del fondo bloqueado y foco devuelto al cerrar. Con modales apiladas solo
 * responde la que tiene el foco, así Esc cierra la de arriba y no todas.
 *
 * @param panel la ventana.
 * @param onClose se llama con Esc.
 * @param initialFocus posición del elemento enfocable que recibe el foco al abrir.
 */
export function useModalBehavior(panel: RefObject<HTMLElement | null>, onClose: () => void, initialFocus: number) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    focusables(panel.current)[initialFocus]?.focus()

    function onKeyDown(event: KeyboardEvent) {
      const isOnTop = Boolean(panel.current?.contains(document.activeElement))
      // Con un recorrido guiado abierto (driver.js), Esc cierra el recorrido y no la ventana.
      const tourOpen = document.body.classList.contains('driver-active')
      if (isOnTop && !tourOpen && event.key === 'Escape') close.current()
      if (isOnTop && event.key === 'Tab') keepFocusInside(event, focusables(panel.current))
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      opener?.focus()
    }
  }, [panel, initialFocus])
}

function focusables(root: HTMLElement | null): HTMLElement[] {
  return root ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)) : []
}

/** Al tabular desde el último vuelve al primero, y al revés. */
function keepFocusInside(event: KeyboardEvent, items: HTMLElement[]) {
  const first = items[0]
  const last = items[items.length - 1]
  const leavingEnd = !event.shiftKey && document.activeElement === last
  const leavingStart = event.shiftKey && document.activeElement === first
  const target = (
    [
      [leavingEnd, first],
      [leavingStart, last],
    ] as const
  ).find(([applies]) => applies)?.[1]
  if (target) {
    event.preventDefault()
    target.focus()
  }
}
