import { CalendarClock, Clock, Phone, Scissors, UserRound } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { errorMessage } from '../../../shared/api/errors'
import { businessToday } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import type { PublicService } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button, ButtonLink } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { Field } from '../../../shared/ui/Field'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { inputClasses } from '../../../shared/ui/styles'
import { TextInput } from '../../../shared/ui/TextInput'
import { usePublicServices } from '../../public-booking/api/queries'
import { professionalsFor } from '../../public-booking/model/professionals'
import { ProfessionalFilter } from '../agenda/components/ProfessionalFilter'
import { useCreateManualBooking } from '../api/queries'
import { DepositPolicy } from '../manual-booking/components/DepositPolicy'
import { FreeTimes } from '../manual-booking/components/FreeTimes'
import { ManualBookingResult } from '../manual-booking/components/ManualBookingResult'
import {
  buildManualBookingInput,
  emptyManualBooking,
  type DepositChoice,
  type ManualBookingForm,
} from '../manual-booking/model/manualBooking'

const NO_DEPOSIT: DepositChoice = { wantsOptionalDeposit: false, amount: '' }

/** Reserva manual del emprendedor, sin los límites públicos (RN-10, RN-15). */
export function CreateAppointmentPage() {
  const servicesQuery = usePublicServices()
  const services = servicesQuery.data?.servicios ?? []
  const [serviceId, setServiceId] = useState<number>()
  const [chosenProfessionalId, setChosenProfessionalId] = useState<number>()
  const [form, setForm] = useState(() => emptyManualBooking(businessToday()))
  const [deposit, setDeposit] = useState(NO_DEPOSIT)
  const create = useCreateManualBooking()
  const service = services.find((item) => item.id === serviceId)
  const candidates = professionalsFor(service, servicesQuery.data?.profesionales ?? [])
  const professional = candidates.find((item) => item.id === chosenProfessionalId) ?? candidates[0]

  function chooseService(id: number) {
    setServiceId(id)
    setDeposit({ wantsOptionalDeposit: false, amount: services.find((item) => item.id === id)?.monto_sena ?? '' })
  }

  function update(field: keyof ManualBookingForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (service) create.mutate(buildManualBookingInput(form, service, deposit, professional?.id))
  }

  function startOver() {
    create.reset()
    setForm(emptyManualBooking(form.fecha))
    setDeposit(NO_DEPOSIT)
    setServiceId(undefined)
  }

  return create.data ? (
    <ManualBookingResult onCreateAnother={startOver} turn={create.data.turno} />
  ) : (
    <>
      <PageHeader
        actions={
          <ButtonLink to="/panel/agenda" variant="secondary">
            Cancelar
          </ButtonLink>
        }
        description="Para turnos que te piden por teléfono, WhatsApp o en el local."
        eyebrow="Agenda"
        title="Nuevo turno"
      />
      <form className="grid items-start gap-5 lg:grid-cols-2" onSubmit={submit}>
        <Section icon={CalendarClock} title="Turno">
          <Field error={servicesError(servicesQuery)} label="Servicio" tour="turno-servicio">
            <select
              className={inputClasses}
              onChange={(event) => chooseService(Number(event.target.value))}
              required
              value={serviceId ?? ''}
            >
              <option value="">{servicesQuery.isPending ? 'Cargando servicios…' : 'Elegí un servicio'}</option>
              {services.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre} · {item.duracion_minutos} min · {formatMoney(item.precio)}
                </option>
              ))}
            </select>
          </Field>
          {candidates.length > 1 && (
            <div className="flex flex-col gap-1.5" data-tour="turno-profesional">
              <span className="text-sm font-semibold">Con quién</span>
              <ProfessionalFilter
                includeAll={false}
                label="Profesional"
                onChange={setChosenProfessionalId}
                professionals={candidates}
                value={professional?.id}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fecha" tour="turno-fecha">
              <input
                className={inputClasses}
                onChange={(event) => update('fecha', event.target.value)}
                required
                type="date"
                value={form.fecha}
              />
            </Field>
            <Field label="Hora de inicio">
              <TextInput
                icon={Clock}
                onChange={(event) => update('hora_inicio', event.target.value)}
                required
                type="time"
                value={form.hora_inicio}
              />
            </Field>
          </div>
          <FreeTimes
            date={form.fecha}
            onChoose={(time) => update('hora_inicio', time)}
            professionalId={professional?.id}
            selected={form.hora_inicio}
            serviceId={service?.id}
          />
          {service && <DepositPolicy deposit={deposit} onChange={setDeposit} service={service} />}
        </Section>
        <Section icon={UserRound} title="Cliente" tour="turno-cliente">
          <ClientFields form={form} onChange={update} />
          {service && <Summary professionalName={professional?.nombre} service={service} />}
          {create.error && <Alert>{errorMessage(create.error, 'No se pudo crear el turno.')}</Alert>}
          <Button data-tour="turno-crear" disabled={create.isPending || services.length === 0} type="submit">
            {create.isPending ? 'Guardando…' : 'Crear turno'}
          </Button>
        </Section>
      </form>
    </>
  )
}

function servicesError(query: ReturnType<typeof usePublicServices>): string | undefined {
  const withoutBusiness = query.isSuccess && !query.data.negocio
  const message = withoutBusiness ? 'No hay un negocio configurado para crear turnos.' : undefined
  return query.error ? errorMessage(query.error, 'No se pudieron cargar los servicios.') : message
}

interface SectionProps {
  icon: typeof UserRound
  title: string
  /** Identificador para el recorrido guiado. */
  tour?: string
  children: ReactNode
}

function Section({ icon: Icon, title, tour, children }: SectionProps) {
  return (
    <Card className="flex flex-col gap-4" data-tour={tour}>
      <h2 className="m-0 flex items-center gap-2.5 text-lg font-bold">
        <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        {title}
      </h2>
      {children}
    </Card>
  )
}

interface ClientFieldsProps {
  form: ManualBookingForm
  onChange: (field: keyof ManualBookingForm, value: string) => void
}

const CLIENT_FIELDS = [
  { field: 'nombre', label: 'Nombre', autoComplete: 'given-name', maxLength: 100, required: true },
  { field: 'apellido', label: 'Apellido', autoComplete: 'family-name', maxLength: 100, required: true },
  { field: 'telefono', label: 'Teléfono', autoComplete: 'tel', maxLength: 30, required: true, type: 'tel' },
  { field: 'email', label: 'Email (opcional)', autoComplete: 'email', type: 'email', required: false },
] as const

/** Datos del cliente y, si el turno es para otra persona, quién lo pidió. */
function ClientFields({ form, onChange }: ClientFieldsProps) {
  const [forSomeoneElse, setForSomeoneElse] = useState(false)

  function toggleSomeoneElse(checked: boolean) {
    setForSomeoneElse(checked)
    if (!checked) onChange('reservado_por', '')
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {CLIENT_FIELDS.map(({ field, label, ...input }) => (
          <Field key={field} label={label}>
            <input
              {...input}
              className={inputClasses}
              onChange={(event) => onChange(field, event.target.value)}
              value={form[field]}
            />
          </Field>
        ))}
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm">
        <input
          checked={forSomeoneElse}
          className="size-4 accent-brand"
          onChange={(event) => toggleSomeoneElse(event.target.checked)}
          type="checkbox"
        />
        Lo pidió otra persona (por ejemplo, un familiar)
      </label>
      {forSomeoneElse && (
        <Field hint="Queda registrado en el turno; los datos de arriba son de quien se atiende." label="Quién lo pidió">
          <TextInput
            icon={Phone}
            maxLength={200}
            onChange={(event) => onChange('reservado_por', event.target.value)}
            placeholder="Ej. Carla, la mamá"
            required
            value={form.reservado_por}
          />
        </Field>
      )}
    </>
  )
}

/** Lo que se va a registrar, para revisar antes de guardar. */
function Summary({ service, professionalName }: { service: PublicService; professionalName?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand-soft/50 p-3.5 text-sm">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-brand">
        <Scissors aria-hidden="true" className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <strong className="truncate">{service.nombre}</strong>
        <span className="text-ink-soft">
          {service.duracion_minutos} min{professionalName && ` · con ${professionalName}`}
        </span>
      </div>
      <strong className="text-base whitespace-nowrap">{formatMoney(service.precio)}</strong>
    </div>
  )
}
