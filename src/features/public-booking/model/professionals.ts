import type { PublicProfessional, PublicService } from '../../../shared/types/contracts'

/**
 * Profesionales que atienden el servicio (RN-19). La API ya resuelve la agenda
 * única: con un solo profesional activo, figura con todos los servicios.
 */
export function professionalsFor(
  service: PublicService | undefined,
  professionals: PublicProfessional[],
): PublicProfessional[] {
  return service ? professionals.filter((professional) => professional.servicios.includes(service.id)) : []
}

/**
 * El servicio se puede reservar: algún profesional activo lo hace. Sin datos
 * de profesionales (lista vacía), la decisión queda en manos de la API.
 */
export function isBookable(service: PublicService, professionals: PublicProfessional[]): boolean {
  return professionals.length === 0 || professionalsFor(service, professionals).length > 0
}

/** Hay que preguntar con quién: más de un profesional hace el servicio (RN-20). */
export function needsProfessionalChoice(candidates: PublicProfessional[]): boolean {
  return candidates.length > 1
}

/** El elegido si sigue entre los candidatos; con uno solo, ese. */
export function resolveProfessional(
  candidates: PublicProfessional[],
  chosenId: number | undefined,
): PublicProfessional | undefined {
  const chosen = candidates.find((professional) => professional.id === chosenId)
  return chosen ?? (needsProfessionalChoice(candidates) ? undefined : candidates[0])
}

/** Iniciales para el avatar: "Lucía Pérez" → "LP". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}
