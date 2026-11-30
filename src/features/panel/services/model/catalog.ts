import type { PublicService } from '../../../../shared/types/contracts'

export type ServiceFilter = 'todos' | 'activos' | 'obligatoria' | 'opcional' | 'sin_sena' | 'inactivos'

interface FilterDefinition {
  value: ServiceFilter
  label: string
  matches: (service: PublicService) => boolean
}

/** Filtros del catálogo: cada uno sabe qué servicios incluye. */
export const SERVICE_FILTERS: FilterDefinition[] = [
  { value: 'todos', label: 'Todos', matches: () => true },
  { value: 'activos', label: 'Activos', matches: (service) => service.activo },
  {
    value: 'obligatoria',
    label: 'Seña obligatoria',
    matches: (service) => service.modalidad_sena === 'obligatoria',
  },
  {
    value: 'opcional',
    label: 'Seña opcional',
    matches: (service) => service.modalidad_sena === 'opcional',
  },
  {
    value: 'sin_sena',
    label: 'Sin seña',
    matches: (service) => service.modalidad_sena === 'sin_sena',
  },
  { value: 'inactivos', label: 'Inactivos', matches: (service) => !service.activo },
]

const normalize = (text: string) => text.trim().toLocaleLowerCase('es-AR')

function matchesSearch(service: PublicService, search: string): boolean {
  return normalize(service.nombre).includes(normalize(search))
}

/** Servicios que cumplen el filtro y contienen el texto buscado. */
export function filterServices(services: PublicService[], filter: ServiceFilter, search: string): PublicService[] {
  const definition = SERVICE_FILTERS.find((item) => item.value === filter) ?? SERVICE_FILTERS[0]
  return services.filter((service) => definition.matches(service) && matchesSearch(service, search))
}

/** Cantidad de servicios que incluye cada filtro. */
export function countByFilter(services: PublicService[]): Record<ServiceFilter, number> {
  const entries = SERVICE_FILTERS.map(
    (definition) => [definition.value, services.filter(definition.matches).length] as const,
  )
  return Object.fromEntries(entries) as Record<ServiceFilter, number>
}

/** Agrega o reemplaza un servicio y mantiene el orden alfabético. */
export function upsertService(services: PublicService[], service: PublicService): PublicService[] {
  const others = services.filter((item) => item.id !== service.id)
  return [...others, service].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es-AR'))
}
