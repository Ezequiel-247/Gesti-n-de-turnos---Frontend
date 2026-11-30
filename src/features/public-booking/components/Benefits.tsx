import { CalendarCheck2, MailCheck, MessageCircle, ShieldCheck, type LucideIcon } from 'lucide-react'
import { cx } from '../../../shared/ui/styles'
import { usePublicServices } from '../api/queries'
import { bookingBenefits, type Benefit } from '../model/business'

const ICONS: LucideIcon[] = [CalendarCheck2, MailCheck, MessageCircle]

interface BenefitsProps {
  /** `strip`: tres tarjetas a lo ancho. `stack`: una sola tarjeta para una columna lateral. */
  layout: 'strip' | 'stack'
  className?: string
}

/** Beneficios reales del servicio, con el plazo de cancelación del negocio. */
export function Benefits({ layout, className }: BenefitsProps) {
  const benefits = bookingBenefits(usePublicServices().data?.negocio ?? null)
  return layout === 'strip' ? (
    <section aria-label="Beneficios" className={className}>
      <div className="grid gap-3 sm:grid-cols-3">
        {benefits.map((benefit, index) => (
          <div className="flex items-center gap-3 rounded-2xl bg-surface/80 p-3.5 shadow-card" key={benefit.title}>
            <BenefitText benefit={benefit} icon={ICONS[index]} />
          </div>
        ))}
      </div>
    </section>
  ) : (
    <section
      aria-labelledby="benefits-title"
      className={cx('flex-col overflow-hidden rounded-2xl border border-line bg-surface/80 shadow-card', className)}
    >
      <h2
        className="m-0 flex items-center gap-2 border-b border-line px-5 py-3 text-sm font-bold text-accent"
        id="benefits-title"
      >
        <ShieldCheck aria-hidden="true" className="size-4" /> Reservá tranquilo
      </h2>
      <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
        {benefits.map((benefit, index) => (
          <li className="flex items-center gap-3 px-5 py-3" key={benefit.title}>
            <BenefitText benefit={benefit} icon={ICONS[index]} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function BenefitText({ benefit, icon: Icon }: { benefit: Benefit; icon: LucideIcon }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"
      >
        <Icon className="size-4" />
      </span>
      <p className="m-0 text-sm leading-snug">
        <strong className="block">{benefit.title}</strong>
        <span className="text-xs text-ink-soft">{benefit.text}</span>
      </p>
    </>
  )
}
