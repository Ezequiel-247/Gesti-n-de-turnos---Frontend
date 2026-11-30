import { Banknote, Check, Clock, Scissors, TriangleAlert, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../../../shared/api/errors'
import { formatMoney } from '../../../../shared/format/money'
import type { AdminProfessional, PublicService } from '../../../../shared/types/contracts'
import { Alert } from '../../../../shared/ui/Alert'
import { Button } from '../../../../shared/ui/Button'
import { Drawer, DrawerForm } from '../../../../shared/ui/Drawer'
import { Field } from '../../../../shared/ui/Field'
import { cx, inputClasses } from '../../../../shared/ui/styles'
import { TextInput } from '../../../../shared/ui/TextInput'
import { initials } from '../../../public-booking/model/professionals'
import { useAssignServiceStaff, usePanelProfessionals, useSaveService } from '../../api/queries'
import { startTour } from '../../tour/panelTour'
import { useFirstVisitTour } from '../../tour/useFirstVisitTour'
import { initialStaff, staffChanges } from '../model/serviceStaff'
import {
  DEPOSIT_MODES,
  isDepositMode,
  moneyPreview,
  toFormValues,
  toServiceInput,
  withDepositMode,
  type ServiceFormValues,
} from '../model/serviceForm'

interface ServiceEditorProps {
  /** Servicio a editar; sin él, se crea uno nuevo. */
  service?: PublicService
  onClose: () => void
}

/** Formulario para crear o editar un servicio. */
export function ServiceEditor({ service, onClose }: ServiceEditorProps) {
  useFirstVisitTour('editor-servicio', 450)
  const [form, setForm] = useState(() => toFormValues(service))
  const [formError, setFormError] = useState('')
  const professionals = usePanelProfessionals().data ?? []
  const [chosenStaff, setChosenStaff] = useState<number[]>()
  const staff = chosenStaff ?? initialStaff(service?.id, professionals)
  const save = useSaveService()
  const assign = useAssignServiceStaff()
  const isEditing = service !== undefined
  const isSaving = save.isPending || assign.isPending

  function update<K extends keyof ServiceFormValues>(field: K, value: ServiceFormValues[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  /** Después de guardar el servicio, ajusta quién lo hace; recién ahí cierra. */
  function assignStaff(serviceId: number) {
    const changes = staffChanges(serviceId, professionals, staff)
    const onError = (error: unknown) =>
      setFormError(errorMessage(error, 'El servicio se guardó, pero no se pudo asignar a los profesionales.'))
    if (changes.length === 0) onClose()
    else assign.mutate(changes, { onSuccess: onClose, onError })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = toServiceInput(form)
    setFormError(result.ok ? '' : result.error)
    if (result.ok) {
      save.mutate(
        { serviceId: service?.id, input: result.input },
        {
          onSuccess: ({ servicio }) => assignStaff(servicio.id),
          onError: (error) => setFormError(errorMessage(error, 'No se pudo guardar el servicio.')),
        },
      )
    }
  }

  return (
    <Drawer
      description="Los cambios se ven en la reserva pública apenas guardás."
      onClose={onClose}
      onHelp={() => startTour('editor-servicio')}
      title={isEditing ? 'Editar servicio' : 'Crear servicio'}
    >
      <DrawerForm
        footer={
          <>
            <Button disabled={isSaving} onClick={onClose} variant="secondary">
              Cancelar
            </Button>
            <Button data-tour="guardar" disabled={isSaving} type="submit">
              {submitLabel(isSaving, isEditing)}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="sm:col-span-2" label="Nombre del servicio" tour="servicio-nombre">
            <TextInput
              icon={Scissors}
              maxLength={120}
              onChange={(event) => update('nombre', event.target.value)}
              placeholder="Ej. Corte clásico"
              required
              value={form.nombre}
            />
          </Field>
          <Field label="Duración (minutos)" tour="servicio-duracion">
            <TextInput
              icon={Clock}
              max={32767}
              min={1}
              onChange={(event) => update('duracion', event.target.value)}
              required
              type="number"
              value={form.duracion}
            />
          </Field>
          <MoneyField
            label="Precio"
            onChange={(value) => update('precio', value)}
            placeholder="Ej. 2000"
            tour="servicio-precio"
            value={form.precio}
          />
          <Field
            className="sm:col-span-2"
            hint="La seña es un mínimo: el cliente puede pagar más, hasta el precio."
            label="Modalidad de seña"
            tour="servicio-sena"
          >
            <select
              className={inputClasses}
              onChange={(event) => {
                const mode = event.target.value
                if (isDepositMode(mode)) setForm((current) => withDepositMode(current, mode))
              }}
              value={form.modalidadSena}
            >
              {DEPOSIT_MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
          </Field>
          {form.modalidadSena !== 'sin_sena' && (
            <MoneyField
              hint="Mayor que cero y hasta el precio."
              label="Seña mínima"
              onChange={(value) => update('montoSena', value)}
              placeholder="Ej. 500"
              value={form.montoSena}
            />
          )}
          <label
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-field px-3.5 text-sm sm:col-span-2"
            data-tour="servicio-publicado"
          >
            <input
              checked={form.activo}
              className="size-5 accent-brand"
              onChange={(event) => update('activo', event.target.checked)}
              type="checkbox"
            />
            Visible para reservar
          </label>
        </div>
        {professionals.length > 0 && (
          <StaffPicker chosen={staff} onChange={setChosenStaff} professionals={professionals} />
        )}
        {formError && <Alert>{formError}</Alert>}
      </DrawerForm>
    </Drawer>
  )
}

interface StaffPickerProps {
  professionals: AdminProfessional[]
  chosen: number[]
  onChange: (chosen: number[]) => void
}

/** Quién hace el servicio. Sin nadie, el público no lo puede reservar. */
function StaffPicker({ professionals, chosen, onChange }: StaffPickerProps) {
  function toggle(id: number) {
    onChange(chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id])
  }

  return (
    <fieldset className="m-0 flex flex-col gap-2.5 border-0 border-t border-line p-0 pt-5" data-tour="servicio-quien">
      <legend className="float-left mb-2.5 flex w-full items-center gap-2 p-0 text-sm font-semibold">
        <Users aria-hidden="true" className="size-4 text-brand" /> Quién lo hace
      </legend>
      <div className="flex flex-wrap gap-2">
        {professionals.map((professional) => (
          <label
            className={cx(
              'flex cursor-pointer items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm font-semibold transition-colors',
              chosen.includes(professional.id)
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-line bg-surface text-ink-soft hover:border-brand/40',
            )}
            key={professional.id}
          >
            <input
              checked={chosen.includes(professional.id)}
              className="sr-only"
              onChange={() => toggle(professional.id)}
              type="checkbox"
            />
            <span
              aria-hidden="true"
              className={cx(
                'grid size-7 place-items-center rounded-full text-xs',
                chosen.includes(professional.id) ? 'bg-brand text-white' : 'bg-canvas',
              )}
            >
              {chosen.includes(professional.id) ? <Check className="size-4" /> : initials(professional.nombre)}
            </span>
            {professional.nombre}
            {!professional.activo && <span className="font-normal">(inactivo)</span>}
          </label>
        ))}
      </div>
      {chosen.length === 0 && (
        <p className="m-0 flex items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs font-semibold text-warning">
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          Sin nadie asignado, los clientes no lo van a poder reservar.
        </p>
      )}
    </fieldset>
  )
}

function submitLabel(isSaving: boolean, isEditing: boolean): string {
  const idle = isEditing ? 'Guardar cambios' : 'Crear servicio'
  return isSaving ? 'Guardando…' : idle
}

interface MoneyFieldProps {
  label: string
  value: string
  placeholder: string
  hint?: string
  tour?: string
  onChange: (value: string) => void
}

/** Importe en texto libre con la vista previa de cómo se guardará. */
function MoneyField({ label, value, placeholder, hint, tour, onChange }: MoneyFieldProps) {
  return (
    <Field
      hint={
        <>
          Se guardará como <strong>{moneyPreview(value, formatMoney)}</strong>
          {hint && `. ${hint}`}
        </>
      }
      label={label}
      tour={tour}
    >
      <TextInput
        icon={Banknote}
        inputMode="decimal"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required
        type="text"
        value={value}
      />
    </Field>
  )
}
