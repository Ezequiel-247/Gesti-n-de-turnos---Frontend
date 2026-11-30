import { ArrowRight, CalendarPlus, Check, Link2, MapPin, Phone, Store, Ticket, Upload } from 'lucide-react'
import { useState, type ComponentType, type ReactNode } from 'react'
import { turnState } from '../../../shared/booking/turnState'
import type { BookingCreationResponse, PublicBusiness, TurnDetails } from '../../../shared/types/contracts'
import { Badge } from '../../../shared/ui/Badge'
import { Button, ButtonAnchor, ButtonLink } from '../../../shared/ui/Button'
import { WhatsAppIcon } from '../../../shared/ui/WhatsAppIcon'
import { DepositReceiptUpload } from './DepositReceiptUpload'
import { TurnTicket } from './TurnTicket'

interface BookingResultViewProps {
  business: PublicBusiness | null
  customerName: string
  response: BookingCreationResponse
  onTurnUpdated: (turn: TurnDetails) => void
  onBookAnother: () => void
}

/** Entrada escalonada: primero el tilde y después el resto, si el sistema no pide menos movimiento. */
const REVEAL = 'motion-safe:animate-[fade-up_450ms_ease-out_both]'

function headline(turn: TurnDetails, name: string): { title: string; text: string } {
  return turn.estado === 'pendiente'
    ? {
        title: `${name}, reservamos tu lugar`,
        text: 'El turno queda confirmado cuando el negocio reciba y valide la seña.',
      }
    : {
        title: `¡Listo, ${name}! Tu turno está confirmado`,
        text: 'Te mandamos los detalles por correo.',
      }
}

/** Confirmación de la reserva: festejo, qué sigue, el turno como ticket y dónde queda. */
export function BookingResultView(props: BookingResultViewProps) {
  const { response, customerName, onTurnUpdated } = props
  const { turno, codigo_cancelacion: code } = response
  const state = turnState(turno.estado)
  const { title, text } = headline(turno, customerName)

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-col items-center gap-3 text-center">
        <SuccessMark />
        <div className={REVEAL} style={{ animationDelay: '650ms' }}>
          <Badge tone={state.tone}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> {state.label}
          </Badge>
        </div>
        <h1
          className={`m-0 text-2xl font-extrabold tracking-tight sm:text-3xl ${REVEAL}`}
          style={{ animationDelay: '750ms' }}
        >
          {title}
        </h1>
        <p className={`m-0 max-w-md text-base text-ink-soft ${REVEAL}`} style={{ animationDelay: '850ms' }}>
          {text}
        </p>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className={`flex flex-col gap-5 ${REVEAL}`} style={{ animationDelay: '1000ms' }}>
          <NextSteps {...props} code={code} />
          {props.business && <BusinessLocation business={props.business} />}
        </div>
        <div className={`flex flex-col gap-5 ${REVEAL}`} style={{ animationDelay: '1100ms' }}>
          <TurnTicket turn={turno} />
          <DepositReceiptUpload code={code} onUploaded={onTurnUpdated} turn={turno} />
        </div>
      </div>
    </main>
  )
}

/** Tilde que aparece con un rebote, se dibuja y deja una onda que se expande. */
function SuccessMark() {
  return (
    <span aria-hidden="true" className="relative grid size-20 place-items-center">
      <span className="absolute inset-0 rounded-full bg-accent/25 motion-safe:animate-[ring-out_900ms_ease-out_300ms_both]" />
      <span className="absolute inset-0 rounded-full bg-accent-soft" />
      <span className="relative grid size-14 place-items-center rounded-full bg-linear-to-br from-accent to-[#2bb39b] text-white shadow-raised motion-safe:animate-[check-pop_500ms_cubic-bezier(.34,1.56,.64,1)_both]">
        <Check
          className="size-8 [stroke-dasharray:24] motion-safe:animate-[draw-check_400ms_ease-out_350ms_both]"
          strokeWidth={3}
        />
      </span>
    </span>
  )
}

interface StepProps {
  number: number
  icon: ComponentType<{ className?: string }>
  title: string
  text: string
  children?: ReactNode
}

function Step({ number, icon: Icon, title, text, children }: StepProps) {
  return (
    <li className="flex gap-4 px-5 py-4">
      <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
        <Icon aria-hidden="true" className="size-5" />
        <span className="absolute -top-1.5 -left-1.5 grid size-5 place-items-center rounded-full bg-brand text-[0.65rem] font-bold text-white">
          {number}
        </span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col">
          <strong>{title}</strong>
          <span className="text-sm text-ink-soft">{text}</span>
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </li>
  )
}

type NextStep = Omit<StepProps, 'number' | 'children'> & { action?: ReactNode }

/** Pasos que le quedan al cliente, cada uno con su acción. */
function NextSteps({ response, code, onBookAnother }: BookingResultViewProps & { code: string }) {
  const awaitsDeposit = response.turno.estado === 'pendiente'
  const steps: NextStep[] = [
    ...(awaitsDeposit
      ? [
          {
            icon: Upload,
            title: 'Mandá el comprobante de la seña',
            text: 'Adjuntalo en el formulario de la seña. Cuando el negocio lo valide, el turno queda confirmado.',
          },
        ]
      : []),
    {
      icon: CalendarPlus,
      title: 'Agendalo',
      text: 'Sumalo a tu calendario para no olvidarte.',
      action: (
        <ButtonAnchor href={response.calendario_url} size="sm">
          <CalendarPlus aria-hidden="true" className="size-4" /> Agendar
        </ButtonAnchor>
      ),
    },
    ...(response.whatsapp_url
      ? [
          {
            icon: WhatsAppIcon,
            title: 'Avisale al negocio',
            text: 'Se abre WhatsApp con un mensaje con el servicio, el día y la hora.',
            action: (
              <ButtonAnchor href={response.whatsapp_url} rel="noreferrer" size="sm" target="_blank" variant="accent">
                <WhatsAppIcon className="size-4" /> Avisar por WhatsApp
              </ButtonAnchor>
            ),
          },
        ]
      : []),
    {
      icon: Link2,
      title: 'Guardá el enlace de tu reserva',
      text: 'Con él podés ver tu turno, mandar el comprobante o cancelar. También está en el correo.',
      action: <ReservationLink code={code} />,
    },
  ]

  return (
    <section aria-labelledby="next-steps" className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-card">
      <h2 className="m-0 border-b border-line bg-brand-soft/50 px-5 py-3 text-sm font-bold text-brand" id="next-steps">
        Qué sigue
      </h2>
      <ol className="m-0 flex list-none flex-col divide-y divide-line p-0">
        {steps.map((step, index) => (
          <Step icon={step.icon} key={step.title} number={index + 1} text={step.text} title={step.title}>
            {step.action}
          </Step>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/50 px-5 py-3">
        <span className="text-xs text-ink-soft">¿Venís con alguien? Guardamos tu teléfono y correo.</span>
        <Button onClick={onBookAnother} size="sm" variant="secondary">
          Reservar otro turno <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </section>
  )
}

/** Abre la reserva o copia su enlace para guardarlo. */
function ReservationLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const path = `/turnos/${encodeURIComponent(code)}/cancelar`

  function copy() {
    void navigator.clipboard?.writeText(`${window.location.origin}${path}`).then(() => setCopied(true))
  }

  return (
    <>
      <ButtonLink size="sm" to={path} variant="soft">
        <Ticket aria-hidden="true" className="size-4" /> Ver mi reserva
      </ButtonLink>
      <Button onClick={copy} size="sm" variant="secondary">
        {copied ? <Check aria-hidden="true" className="size-4" /> : <Link2 aria-hidden="true" className="size-4" />}
        {copied ? 'Enlace copiado' : 'Copiar enlace'}
      </Button>
    </>
  )
}

function BusinessLocation({ business }: { business: PublicBusiness }) {
  return (
    <section className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-card">
      <h2 className="m-0 flex items-center gap-2 border-b border-line bg-brand-soft/50 px-5 py-3 text-sm font-bold text-brand">
        <Store aria-hidden="true" className="size-4" /> Dónde te esperamos
      </h2>
      <div className="flex flex-col gap-1.5 px-5 py-4 text-sm">
        <strong className="text-base">{business.nombre}</strong>
        {business.direccion && (
          <span className="flex items-center gap-1.5 text-ink-soft">
            <MapPin aria-hidden="true" className="size-4 shrink-0" /> {business.direccion}
          </span>
        )}
        {business.telefono && (
          <a
            className="flex w-fit items-center gap-1.5 font-semibold text-accent no-underline"
            href={`tel:${business.telefono}`}
          >
            <Phone aria-hidden="true" className="size-4 shrink-0" /> {business.telefono}
          </a>
        )}
      </div>
    </section>
  )
}
