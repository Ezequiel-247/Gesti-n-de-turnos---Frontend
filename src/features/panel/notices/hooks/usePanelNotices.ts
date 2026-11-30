import { addDays, businessToday } from '../../../../shared/format/dates'
import { usePanelProfessionals, usePanelSchedules, usePanelServices, usePanelTurns } from '../../api/queries'
import { buildNotices } from '../model/notices'

/** Días hacia atrás en los que se buscan turnos que quedaron sin cerrar. */
const OVERDUE_DAYS = 14
/** Días hacia adelante en los que se buscan comprobantes; la seña suele pagarse antes. */
const PENDING_DAYS = 30

/** Avisos del panel, recalculados cada vez que cambian los datos en caché. */
export function usePanelNotices() {
  const today = businessToday()
  const services = usePanelServices().data?.servicios
  const professionals = usePanelProfessionals().data
  const schedules = usePanelSchedules().data
  const pending = usePanelTurns({ desde: today, hasta: addDays(today, PENDING_DAYS), estado: 'pendiente' })
  const overdue = usePanelTurns({
    desde: addDays(today, -OVERDUE_DAYS),
    hasta: addDays(today, -1),
    estado: 'confirmado',
  })
  const setupLoaded = services && professionals && schedules
  return buildNotices({
    setup: setupLoaded ? { services, professionals, schedules } : undefined,
    pending: pending.data?.turnos ?? [],
    overdue: overdue.data?.turnos ?? [],
    tomorrow: addDays(today, 1),
  })
}
