/** Une clases condicionales ignorando las falsas. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

const fieldLook = cx(
  'rounded-xl border border-field bg-surface text-ink transition-colors placeholder:text-ink-soft/60',
  'hover:border-brand focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/20',
  'disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-soft',
)

/** Aspecto común de inputs y selects de formularios: ocupan todo el ancho. */
export const inputClasses = cx(fieldLook, 'block min-h-12 w-full px-3.5 py-2.5 text-base')

/** Variante compacta para filtros y barras de herramientas: ancho según el contenido. */
export const compactInputClasses = cx(fieldLook, 'min-h-9 px-3 py-1.5 text-sm')

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger'

/** Colores de fondo y texto suaves para cada tono. */
export const toneClasses: Record<Tone, string> = {
  neutral: 'bg-canvas text-ink-soft',
  brand: 'bg-brand-soft text-brand',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

/** Degradés para la franja superior de las tarjetas, alternados por posición; `avatar` colorea el ícono encima. */
export const BAND_TONES = [
  { band: 'from-brand to-[#6d5cf0]', avatar: 'text-brand' },
  { band: 'from-accent to-[#2bb39b]', avatar: 'text-accent' },
  { band: 'from-[#c2410c] to-[#f59e0b]', avatar: 'text-[#c2410c]' },
  { band: 'from-[#be185d] to-[#f472b6]', avatar: 'text-[#be185d]' },
]

/** Franja gris para lo que está inactivo o no disponible. */
export const MUTED_BAND_TONE = { band: 'from-[#8f8da5] to-[#c9c7d8]', avatar: 'text-ink-soft' }

/** Bandeja gris lavanda que agrupa los chips de un filtro: se distingue del fondo blanco sin gritar. */
export const FILTER_TRACK =
  'flex w-fit max-w-full flex-wrap gap-1.5 rounded-2xl bg-[#cdc8e6] p-1.5 ring-1 ring-[#b5aedb] ring-inset'

const FILTER_CHIP_STATES = {
  active: 'bg-brand text-white shadow-raised',
  idle: 'bg-surface text-ink shadow-card ring-1 ring-[#bfb8e0] hover:text-brand hover:ring-brand/50',
}

/** Chip de la bandeja de filtros, elegido o no. */
export function filterChip(active: boolean): string {
  return cx(
    'flex cursor-pointer items-center gap-2 rounded-xl border-0 px-3.5 py-1.5 text-sm font-semibold transition-all',
    FILTER_CHIP_STATES[active ? 'active' : 'idle'],
  )
}

/** Contador dentro de un chip de filtro: blanco sobre la bandeja, translúcido sobre el elegido. */
export function filterCount(active: boolean): string {
  return cx('rounded-full px-1.5 text-xs tabular-nums', active ? 'bg-white/20 text-white' : 'bg-brand-soft text-brand')
}
