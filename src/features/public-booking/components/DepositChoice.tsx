import { Banknote, Wallet } from 'lucide-react'
import { depositApplies, depositDescription } from '../../../shared/booking/deposit'
import { formatMoney } from '../../../shared/format/money'
import type { PublicService } from '../../../shared/types/contracts'
import { Field } from '../../../shared/ui/Field'
import { TextInput } from '../../../shared/ui/TextInput'
import type { BookingFlow } from '../hooks/useBookingFlow'

/** Seña del turno: explicación, elección (si es opcional) e importe (ADR 0007). */
export function DepositChoice({ service, flow }: { service: PublicService; flow: BookingFlow }) {
  const { wantsOptionalDeposit, depositAmount } = flow.selection
  return (
    <fieldset className="m-0 flex flex-col gap-3 rounded-xl border border-line px-4 pt-1 pb-4">
      <legend className="flex items-center gap-2 px-1 text-sm font-bold">
        <Wallet aria-hidden="true" className="size-4 text-brand" /> Seña
      </legend>
      <p className="m-0 text-sm text-ink-soft">{depositDescription(service)}</p>
      {/* En escritorio, la elección y el importe van lado a lado para no alargar el formulario. */}
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {service.modalidad_sena === 'opcional' && (
          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-field px-3.5 py-2.5 text-sm hover:border-brand lg:mt-6">
            <input
              checked={wantsOptionalDeposit}
              className="size-5 shrink-0 accent-brand"
              onChange={(event) => flow.toggleOptionalDeposit(event.target.checked)}
              type="checkbox"
            />
            <span>Quiero dejar una seña (mínimo {formatMoney(service.monto_sena)})</span>
          </label>
        )}
        {depositApplies(service, wantsOptionalDeposit) && (
          <Field
            hint={`Entre ${formatMoney(service.monto_sena)} y ${formatMoney(service.precio)}. Podés pagar el total.`}
            label="Importe de la seña"
          >
            <TextInput
              icon={Banknote}
              inputMode="decimal"
              max={service.precio}
              min={service.monto_sena}
              onChange={(event) => flow.setDepositAmount(event.target.value)}
              required
              step="0.01"
              type="number"
              value={depositAmount}
            />
          </Field>
        )}
      </div>
    </fieldset>
  )
}
