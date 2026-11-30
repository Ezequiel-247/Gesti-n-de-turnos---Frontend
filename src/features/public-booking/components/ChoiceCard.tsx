import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { BAND_TONES, cx, MUTED_BAND_TONE } from '../../../shared/ui/styles'

interface ChoiceCardProps {
  /** Lugar en la lista: elige el color de la franja. */
  position: number
  selected: boolean
  onChoose: () => void
  /** Sin disponibilidad: gris y deshabilitada. */
  available?: boolean
  /** Ícono o iniciales montados sobre la franja. */
  emblem: ReactNode
  /** `round` para personas, `square` para servicios. */
  emblemShape: 'round' | 'square'
  children: ReactNode
}

/** Opción elegible con franja de color, emblema encima y tilde al elegirla. */
export function ChoiceCard({
  position,
  selected,
  onChoose,
  available = true,
  emblem,
  emblemShape,
  children,
}: ChoiceCardProps) {
  const tone = available ? BAND_TONES[position % BAND_TONES.length] : MUTED_BAND_TONE
  return (
    <button
      aria-checked={selected}
      className={cx(
        'group flex cursor-pointer flex-col overflow-hidden rounded-3xl border-2 bg-surface p-0 text-left transition-all',
        'disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0',
        selected
          ? 'border-brand shadow-raised ring-4 ring-brand/15'
          : 'border-transparent shadow-card hover:-translate-y-0.5 hover:shadow-raised',
      )}
      disabled={!available}
      onClick={onChoose}
      role="radio"
      type="button"
    >
      <span aria-hidden="true" className={cx('relative block h-16 overflow-hidden bg-linear-to-br', tone.band)}>
        <span className="absolute -top-6 -right-6 size-20 rounded-full bg-white/15" />
        <span
          className={cx(
            'absolute top-3 right-3 grid size-7 place-items-center rounded-full border-2 border-white/80 transition-colors',
            selected ? 'bg-white text-brand' : 'bg-white/10',
          )}
        >
          {selected && <Check className="size-4" strokeWidth={3} />}
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-2 px-5 pb-5">
        <span
          aria-hidden="true"
          className={cx(
            'relative z-10 -mt-7 grid size-14 place-items-center border-4 border-surface bg-surface text-lg font-bold shadow-card',
            emblemShape === 'round' ? 'rounded-full' : 'rounded-2xl',
            tone.avatar,
          )}
        >
          {emblem}
        </span>
        {children}
      </span>
    </button>
  )
}
