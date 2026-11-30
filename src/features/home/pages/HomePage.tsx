import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Check,
  Clock,
  FileClock,
  LayoutDashboard,
  Scissors,
  Smartphone,
  type LucideIcon,
} from 'lucide-react'
import { ButtonLink } from '../../../shared/ui/Button'
import { cx } from '../../../shared/ui/styles'

interface Area {
  eyebrow: string
  title: string
  description: string
  icon: LucideIcon
  band: string
  features: string[]
  to: string
  action: string
}

/** Lo que se puede probar en cada lado. Solo funciones que el sistema ya tiene. */
const AREAS: Area[] = [
  {
    eyebrow: 'Lo que ve el cliente',
    title: 'Reservas online',
    description: 'El cliente reserva solo, desde el celular, sin llamar ni esperar respuesta.',
    icon: Smartphone,
    band: 'from-brand to-[#6d5cf0]',
    features: [
      'Elige servicio, profesional, día y horario libre',
      'Paga la seña y sube el comprobante',
      'Recibe la confirmación por correo, con archivo para agendar',
      'Consulta o cancela su turno con un código',
    ],
    to: '/reservar',
    action: 'Reservar un turno',
  },
  {
    eyebrow: 'Lo que ve el negocio',
    title: 'Panel de gestión',
    description: 'El dueño organiza el día y controla los cobros desde un solo lugar.',
    icon: LayoutDashboard,
    band: 'from-accent to-[#2bb39b]',
    features: [
      'Agenda del día con filtros por profesional y estado',
      'Revisión de comprobantes y validación de señas',
      'Servicios, profesionales y horarios con descansos',
      'Turnos cargados a mano, reprogramaciones y reportes',
    ],
    to: '/panel',
    action: 'Entrar al panel',
  },
]

const STACK = ['React 19', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'Django', 'Vitest']

/** Portada de la demo: qué es, qué se puede probar y con qué está hecho. */
export function HomePage() {
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="absolute -top-40 -left-40 size-[34rem] rounded-full bg-brand-soft blur-3xl" />
        <span className="absolute top-40 -right-40 size-[30rem] rounded-full bg-accent-soft/70 blur-3xl" />
      </div>
      <div className="relative mx-auto flex max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6 lg:py-16">
        <Hero />
        <section aria-label="Qué se puede probar" className="grid gap-6 md:grid-cols-2">
          {AREAS.map((area) => (
            <AreaCard area={area} key={area.to} />
          ))}
        </section>
        <Stack />
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col gap-6">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-xs font-bold tracking-widest text-brand uppercase shadow-card">
          <span aria-hidden="true" className="size-2 rounded-full bg-accent" /> Demo en vivo
        </span>
        <h1 className="m-0 text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
          Tu negocio, con cada turno <span className="text-brand">en su lugar.</span>
        </h1>
        <p className="m-0 max-w-xl text-lg leading-relaxed text-ink-soft">
          Un sistema de turnos para peluquerías y pequeños negocios: reservas online con seña y un panel para manejar la
          agenda. Probá los dos lados con los datos de “Peluquería Demo”.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/reservar">
            <CalendarCheck aria-hidden="true" className="size-5" /> Reservar un turno
          </ButtonLink>
          <ButtonLink to="/panel" variant="secondary">
            <LayoutDashboard aria-hidden="true" className="size-5" /> Entrar al panel
          </ButtonLink>
        </div>
      </div>
      <HeroPreview />
    </section>
  )
}

/** Ilustración: un turno confirmado y el resumen del día, como se ven en la demo. */
function HeroPreview() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-sm py-6 lg:max-w-none">
      <div className="absolute top-0 right-0 w-56 rotate-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
        <p className="m-0 text-xs font-bold tracking-widest text-ink-soft uppercase">Hoy</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-linear-to-br from-brand to-[#6d5cf0] text-white">
            <CalendarDays className="size-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <strong className="text-2xl">8</strong>
            <span className="text-xs text-ink-soft">turnos</span>
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-warning-soft px-2.5 py-1.5 text-xs font-semibold text-warning">
          <FileClock className="size-4" /> 1 comprobante por validar
        </div>
      </div>
      <div className="relative mt-16 w-72 -rotate-2 overflow-hidden rounded-3xl bg-surface shadow-raised sm:w-80">
        <div className="relative overflow-hidden bg-linear-to-br from-accent to-[#2bb39b] px-5 py-4 text-white">
          <span className="absolute -top-10 -right-8 size-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <span className="text-xs font-bold tracking-widest text-white/80 uppercase">Tu turno</span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">Confirmado</span>
          </div>
          <p className="relative m-0 mt-1 flex items-center gap-2 text-lg font-bold">
            <Scissors className="size-4" /> Corte clásico
          </p>
          <p className="relative m-0 text-sm text-white/90">con Lucía</p>
        </div>
        <div className="flex items-center gap-4 px-5 py-4">
          <div className="flex w-14 flex-col overflow-hidden rounded-xl border border-line text-center">
            <span className="bg-brand py-0.5 text-[0.65rem] font-bold text-white uppercase">mar</span>
            <span className="text-2xl leading-tight font-bold">1</span>
            <span className="pb-1 text-[0.65rem] font-semibold text-ink-soft uppercase">dic</span>
          </div>
          <span className="flex items-center gap-2 text-xl font-bold">
            <Clock className="size-5 text-brand" /> 10:30
          </span>
        </div>
      </div>
    </div>
  )
}

function AreaCard({ area }: { area: Area }) {
  const Icon = area.icon
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-card transition-all hover:-translate-y-1 hover:shadow-raised">
      <div aria-hidden="true" className={cx('relative h-20 overflow-hidden bg-linear-to-br', area.band)}>
        <span className="absolute -top-8 -right-6 size-28 rounded-full bg-white/15" />
        <span className="absolute right-24 -bottom-10 size-20 rounded-full bg-white/10" />
      </div>
      <div className="flex flex-1 flex-col gap-4 px-6 pb-6">
        <span
          aria-hidden="true"
          className="relative z-10 -mt-8 grid size-16 place-items-center rounded-2xl border-4 border-surface bg-surface text-brand shadow-card"
        >
          <Icon className="size-7" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-xs font-bold tracking-widest text-brand uppercase">{area.eyebrow}</p>
          <h2 className="m-0 text-2xl font-bold">{area.title}</h2>
          <p className="m-0 text-ink-soft">{area.description}</p>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {area.features.map((feature) => (
            <li className="flex items-start gap-2.5 text-sm" key={feature}>
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
              >
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              {feature}
            </li>
          ))}
        </ul>
        <ButtonLink className="mt-auto self-start" to={area.to} variant="soft">
          {area.action} <ArrowRight aria-hidden="true" className="size-4" />
        </ButtonLink>
      </div>
    </article>
  )
}

function Stack() {
  return (
    <section aria-labelledby="stack-title" className="flex flex-col items-center gap-4 text-center">
      <h2 className="m-0 text-sm font-bold tracking-widest text-ink-soft uppercase" id="stack-title">
        Hecho con
      </h2>
      <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">
        {STACK.map((tool) => (
          <li
            className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold shadow-card"
            key={tool}
          >
            {tool}
          </li>
        ))}
      </ul>
    </section>
  )
}
