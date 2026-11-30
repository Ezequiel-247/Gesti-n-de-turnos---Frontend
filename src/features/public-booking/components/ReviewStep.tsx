import {
  ArrowLeft,
  CalendarCheck,
  CalendarDays,
  Check,
  Clock,
  Hourglass,
  IdCard,
  Mail,
  Pencil,
  Phone,
  Scissors,
  UserRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { formatLongDate } from '../../../shared/format/dates'
import type { PublicService } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { cx } from '../../../shared/ui/styles'
import { DetailList } from '../../../shared/ui/DetailList'
import type { BookingFlow } from '../hooks/useBookingFlow'
import { Benefits } from './Benefits'
import { BookingProgress } from './BookingFrame'
import { PaymentTotals } from './ReservationSummary'

interface ReviewStepProps {
  flow: BookingFlow
  service: PublicService
  formError: string
  uncertain: boolean
  isSubmitting: boolean
  onConfirm: () => void
}

/** Paso 4: revisar todo junto antes de reservar. Cada bloque se puede editar. */
export function ReviewStep({ flow, service, formError, uncertain, isSubmitting, onConfirm }: ReviewStepProps) {
  const { selection, customer } = flow
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-5 sm:px-6">
      <BookingProgress step="review" withProfessional={flow.hasTeam} />
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">Revisá tu reserva</h1>
        <p className="m-0 text-base text-ink-soft">Si algo no está bien, editalo antes de confirmar.</p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <ReviewBlock accent="brand" icon={CalendarCheck} onEdit={() => flow.goTo('schedule')} title="Turno">
            <DetailList
              dense
              items={[
                { icon: Scissors, label: 'Servicio', value: service.nombre },
                ...(flow.hasTeam && selection.professional
                  ? [{ icon: UserRound, label: 'Profesional', value: selection.professional.nombre }]
                  : []),
                { icon: CalendarDays, label: 'Fecha', value: selection.date ? formatLongDate(selection.date) : '' },
                { icon: Clock, label: 'Hora', value: selection.time },
                { icon: Hourglass, label: 'Duración', value: `${service.duracion_minutos} minutos` },
              ]}
            />
          </ReviewBlock>
          <Benefits className="hidden lg:flex" layout="stack" />
        </div>
        <div className="flex flex-col gap-5">
          <ReviewBlock accent="accent" icon={IdCard} onEdit={() => flow.goTo('details')} title="Tus datos">
            <DetailList
              dense
              items={[
                { icon: UserRound, label: 'Nombre', value: `${customer.name} ${customer.surname}`.trim() },
                { icon: Phone, label: 'Teléfono', value: customer.phone },
                { icon: Mail, label: 'Correo', value: <span className="break-all">{customer.email}</span> },
              ]}
            />
          </ReviewBlock>
          <ReviewBlock accent="warning" icon={Wallet} onEdit={() => flow.goTo('details')} title="Pago">
            <PaymentTotals selection={selection} service={service} />
            {service.modalidad_sena !== 'sin_sena' && (
              <p className="m-0 text-xs text-ink-soft">
                Si hay seña, después de confirmar vas a poder adjuntar el comprobante de pago.
              </p>
            )}
          </ReviewBlock>
          {formError && <Alert>{formError}</Alert>}
          {uncertain && (
            <Alert title="No reenvíes la solicitud." tone="warning">
              Revisá tu correo y, si no te llegó la confirmación, comunicate con el negocio antes de intentar de nuevo.
            </Alert>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Button onClick={() => flow.goTo('details')} variant="secondary">
              <ArrowLeft aria-hidden="true" className="size-4" /> Volver
            </Button>
            <Button className="sm:flex-1" disabled={isSubmitting || uncertain} onClick={onConfirm}>
              <Check aria-hidden="true" className="size-5" />
              {isSubmitting ? 'Reservando…' : 'Confirmar reserva'}
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}

const ACCENTS = {
  brand: { border: 'border-l-brand', icon: 'text-brand' },
  accent: { border: 'border-l-accent', icon: 'text-accent' },
  warning: { border: 'border-l-warning', icon: 'text-warning' },
}

interface ReviewBlockProps {
  title: string
  icon: LucideIcon
  accent: keyof typeof ACCENTS
  onEdit: () => void
  children: ReactNode
}

/** Bloque de la revisión con borde de color, ícono y acceso para editarlo. */
function ReviewBlock({ title, icon: Icon, accent, onEdit, children }: ReviewBlockProps) {
  return (
    <Card className={cx('flex flex-col gap-3 border-l-4 sm:p-5', ACCENTS[accent].border)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 flex items-center gap-2 text-lg font-bold">
          <Icon aria-hidden="true" className={cx('size-5', ACCENTS[accent].icon)} /> {title}
        </h2>
        <Button aria-label={`Editar ${title.toLowerCase()}`} onClick={onEdit} size="sm" variant="quiet">
          <Pencil aria-hidden="true" className="size-4" /> Editar
        </Button>
      </div>
      {children}
    </Card>
  )
}
