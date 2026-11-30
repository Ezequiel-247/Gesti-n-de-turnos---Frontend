import { useEffect } from 'react'
import { isFirstVisit, startTour, type TourId } from './panelTour'

/**
 * La primera vez que se abre una sección o un formulario en este navegador,
 * arranca su recorrido. Espera `delay` ms para que termine de aparecer y carguen
 * los datos que el recorrido señala.
 */
export function useFirstVisitTour(tour: TourId | undefined, delay: number) {
  useEffect(() => {
    const timer = tour && isFirstVisit(tour) ? window.setTimeout(() => startTour(tour), delay) : undefined
    return () => window.clearTimeout(timer)
  }, [tour, delay])
}
