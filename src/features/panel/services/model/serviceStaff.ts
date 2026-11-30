import type { AdminProfessional, AdminSchedule, PublicService } from '../../../../shared/types/contracts'

/** Quiénes hacen el servicio; para un servicio nuevo, el único profesional si hay uno solo. */
export function initialStaff(serviceId: number | undefined, professionals: AdminProfessional[]): number[] {
  const single = professionals.length === 1 ? [professionals[0].id] : []
  return serviceId === undefined
    ? single
    : professionals.filter((item) => item.servicios.includes(serviceId)).map((item) => item.id)
}

export interface StaffChange {
  professionalId: number
  servicios: number[]
}

/** Los profesionales cuya lista de servicios cambia para que lo hagan exactamente los elegidos. */
export function staffChanges(serviceId: number, professionals: AdminProfessional[], chosen: number[]): StaffChange[] {
  return professionals
    .filter((item) => item.servicios.includes(serviceId) !== chosen.includes(item.id))
    .map((item) => ({
      professionalId: item.id,
      servicios: chosen.includes(item.id)
        ? [...item.servicios, serviceId]
        : item.servicios.filter((id) => id !== serviceId),
    }))
}

/** Profesionales activos sin ninguna franja: el público no los ve. */
export function withoutSchedules(professionals: AdminProfessional[], schedules: AdminSchedule[]): AdminProfessional[] {
  return professionals.filter(
    (item) => item.activo && !schedules.some((schedule) => schedule.profesional_id === item.id),
  )
}

/**
 * Servicios visibles que el público no puede reservar: ningún profesional
 * activo y con horarios los hace. Con un solo profesional activo, ese hace
 * todos los servicios (agenda única, igual que la API). Sin profesionales
 * activos no se marca ninguno: falta algo más básico y se avisa aparte.
 */
export function unstaffedServices(
  services: PublicService[],
  professionals: AdminProfessional[],
  schedules: AdminSchedule[],
): PublicService[] {
  const active = professionals.filter((item) => item.activo)
  const idle = new Set(withoutSchedules(professionals, schedules).map((item) => item.id))
  const singleAgenda = active.length === 1
  const doesIt = (professional: AdminProfessional, service: PublicService) =>
    !idle.has(professional.id) && (singleAgenda || professional.servicios.includes(service.id))
  return active.length === 0
    ? []
    : services.filter((service) => service.activo && !active.some((item) => doesIt(item, service)))
}
