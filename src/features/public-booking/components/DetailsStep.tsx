import { ArrowLeft, ArrowRight, Mail, Phone, UserRound, type LucideIcon } from 'lucide-react'
import type { FormEvent } from 'react'
import { Button } from '../../../shared/ui/Button'
import { Field } from '../../../shared/ui/Field'
import { TextInput } from '../../../shared/ui/TextInput'
import type { BookingFlow } from '../hooks/useBookingFlow'
import { depositIsAcceptable, type CustomerFields } from '../model/booking'
import { BandHeader } from './BandHeader'
import { Benefits } from './Benefits'
import { BookingProgress } from './BookingFrame'
import { DepositChoice } from './DepositChoice'
import { ReservationSummary } from './ReservationSummary'

const CUSTOMER_INPUTS: {
  field: keyof CustomerFields
  label: string
  icon: LucideIcon
  placeholder: string
  autoComplete: string
  maxLength?: number
  type?: string
  inputMode?: 'tel' | 'email'
}[] = [
  {
    field: 'name',
    label: 'Nombre',
    icon: UserRound,
    placeholder: 'Ej. Ana',
    autoComplete: 'given-name',
    maxLength: 100,
  },
  {
    field: 'surname',
    label: 'Apellido',
    icon: UserRound,
    placeholder: 'Ej. Pérez',
    autoComplete: 'family-name',
    maxLength: 100,
  },
  {
    field: 'phone',
    label: 'Teléfono',
    icon: Phone,
    placeholder: 'Ej. 11 2345 6789',
    autoComplete: 'tel',
    maxLength: 30,
    type: 'tel',
    inputMode: 'tel',
  },
  {
    field: 'email',
    label: 'Correo electrónico',
    icon: Mail,
    placeholder: 'Ej. ana@gmail.com',
    autoComplete: 'email',
    type: 'email',
    inputMode: 'email',
  },
]

/** Paso 3: datos del cliente y seña. Pasa a revisar; todavía no reserva. */
export function DetailsStep({ flow }: { flow: BookingFlow }) {
  const { service } = flow.selection

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    flow.goTo('review')
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6">
      <BookingProgress step="details" withProfessional={flow.hasTeam} />
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">Tus datos</h1>
        <p className="m-0 text-base text-ink-soft">Los usamos para confirmarte el turno y avisarte si hay cambios.</p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <section className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-raised">
          <BandHeader
            icon={UserRound}
            subtitle="Te enviamos la confirmación del turno a tu correo."
            title="Tus datos de contacto"
          />
          <form className="flex flex-col" onSubmit={review}>
            <div className="flex flex-col gap-4 px-6 py-5">
              <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                {CUSTOMER_INPUTS.map(({ field, label, ...input }) => (
                  <Field key={field} label={label}>
                    <TextInput
                      {...input}
                      onChange={(event) => flow.updateCustomer(field, event.target.value)}
                      required
                      value={flow.customer[field]}
                    />
                  </Field>
                ))}
              </div>
              {service && service.modalidad_sena !== 'sin_sena' && <DepositChoice flow={flow} service={service} />}
            </div>
            <div className="flex justify-end gap-2 border-t border-line bg-canvas/50 px-6 py-4">
              <Button aria-label="Volver" onClick={() => flow.goTo('schedule')} variant="soft">
                <ArrowLeft aria-hidden="true" className="size-5" /> <span className="hidden sm:inline">Volver</span>
              </Button>
              <Button disabled={!depositIsAcceptable(flow.selection)} type="submit">
                Revisar reserva <ArrowRight aria-hidden="true" className="size-5" />
              </Button>
            </div>
          </form>
        </section>
        <div className="flex flex-col gap-5">
          {service && (
            <ReservationSummary onChange={() => flow.goTo('schedule')} selection={flow.selection} service={service} />
          )}
          <Benefits className="hidden lg:flex" layout="stack" />
        </div>
      </div>
    </main>
  )
}
