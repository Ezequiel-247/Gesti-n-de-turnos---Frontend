import { Hand, HandHeart, Palette, Scissors, Sparkles, Wind, type LucideIcon } from 'lucide-react'

/** Palabras clave del nombre del servicio y el ícono que lo representa. */
const SERVICE_ICONS: { keywords: string[]; icon: LucideIcon }[] = [
  { keywords: ['color', 'tintura', 'mechas', 'balayage', 'reflejos'], icon: Palette },
  { keywords: ['alisado', 'brushing', 'keratina', 'planchita'], icon: Wind },
  { keywords: ['uña', 'manicur', 'pedicur', 'esmalt'], icon: Hand },
  { keywords: ['masaje', 'spa', 'relaj'], icon: HandHeart },
  { keywords: ['peinado', 'maquillaje', 'novia', 'evento', 'tratamiento'], icon: Sparkles },
]

/**
 * Ícono del servicio según su nombre, sin distinguir mayúsculas ni acentos.
 * Sin coincidencias, usa la tijera.
 */
export function serviceIcon(name: string): LucideIcon {
  const normalized = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const match = SERVICE_ICONS.find(({ keywords }) =>
    keywords.some((keyword) => normalized.includes(keyword.normalize('NFD').replace(/[̀-ͯ]/g, ''))),
  )
  return match?.icon ?? Scissors
}
