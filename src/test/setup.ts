import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

// Los recorridos guiados del panel no arrancan solos durante las pruebas.
beforeEach(() => {
  for (const section of [
    'hoy',
    'agenda',
    'senas',
    'profesionales',
    'servicios',
    'horarios',
    'reportes',
    'nuevo-turno',
    'editor-profesional',
    'editor-servicio',
    'editor-franja',
  ]) {
    localStorage.setItem(`panel-tour-visto:${section}`, '1')
  }
})

afterEach(() => {
  cleanup()
})

// jsdom no implementa el desplazamiento de la ventana.
window.scrollTo = () => {}

// jsdom no implementa matchMedia: se simula una pantalla ancha.
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList
