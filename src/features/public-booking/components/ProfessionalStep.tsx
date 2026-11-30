import { ArrowLeft, ArrowRight, CalendarClock, Scissors } from 'lucide-react'
import type { PublicProfessional, PublicService } from '../../../shared/types/contracts'
import { Button } from '../../../shared/ui/Button'
import type { BookingFlow } from '../hooks/useBookingFlow'
import { initials } from '../model/professionals'
import { BookingProgress } from './BookingFrame'
import { ChoiceCard } from './ChoiceCard'

/** Paso 2 (con equipo): elegir con quién atenderse entre quienes hacen el servicio. */
export function ProfessionalStep({ flow, service }: { flow: BookingFlow; service: PublicService }) {
  const chosen = flow.selection.professional
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pt-6 pb-6 sm:px-6 lg:pb-8">
      <BookingProgress step="professional" withProfessional={flow.hasTeam} />
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-3xl font-extrabold tracking-tight sm:text-4xl">¿Con quién te querés atender?</h1>
        <p className="m-0 text-base text-ink-soft sm:text-lg">
          Estos profesionales hacen <strong className="text-ink">{service.nombre}</strong>.
        </p>
      </div>
      <div aria-label="Profesionales" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup">
        {flow.candidates.map((professional, index) => (
          <ProfessionalCard
            key={professional.id}
            position={index}
            onChoose={() => flow.chooseProfessional(professional.id)}
            professional={professional}
            selected={chosen?.id === professional.id}
          />
        ))}
      </div>
      <div className="flex gap-4 rounded-2xl bg-accent-soft/70 p-5">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-accent shadow-card"
        >
          <CalendarClock className="size-5" />
        </span>
        <p className="m-0 text-sm leading-relaxed text-ink-soft sm:text-base">
          <strong className="block text-ink">Cada profesional tiene su propia agenda</strong>
          En el paso siguiente vas a ver solo los días y horarios libres de quien elijas.
        </p>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 flex gap-3 border-t border-line bg-surface/95 p-4 backdrop-blur lg:static lg:justify-between lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <Button onClick={() => flow.goTo('service')} variant="secondary">
          <ArrowLeft aria-hidden="true" className="size-4" /> <span className="hidden sm:inline">Volver</span>
        </Button>
        <Button className="flex-1 sm:flex-none" disabled={!chosen} onClick={() => flow.goTo('schedule')}>
          Elegir día y horario <ArrowRight aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </main>
  )
}

interface ProfessionalCardProps {
  professional: PublicProfessional
  position: number
  selected: boolean
  onChoose: () => void
}

function ProfessionalCard({ professional, position, selected, onChoose }: ProfessionalCardProps) {
  const count = professional.servicios.length
  return (
    <ChoiceCard
      emblem={initials(professional.nombre)}
      emblemShape="round"
      onChoose={onChoose}
      position={position}
      selected={selected}
    >
      <strong className="truncate text-lg text-ink">{professional.nombre}</strong>
      <span className="flex items-center gap-1.5 text-sm text-ink-soft">
        <Scissors aria-hidden="true" className="size-4" />
        Hace {count} {count === 1 ? 'servicio' : 'servicios'}
      </span>
    </ChoiceCard>
  )
}
