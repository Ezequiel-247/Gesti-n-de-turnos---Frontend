import { Wallet } from 'lucide-react'
import { formatMoney } from '../../../../shared/format/money'
import type { PublicService } from '../../../../shared/types/contracts'
import { Badge } from '../../../../shared/ui/Badge'
import { inputClasses } from '../../../../shared/ui/styles'
import { depositBadge, type DepositChoice } from '../model/manualBooking'

interface DepositPolicyProps {
  service: PublicService
  deposit: DepositChoice
  onChange: (deposit: DepositChoice) => void
}

const NOTES = {
  sin_sena: 'Este servicio se registra sin seña.',
  opcional: '',
  obligatoria: 'El turno queda pendiente hasta que se registre y valide la seña.',
}

/** Política de seña del servicio y, si corresponde, el importe acordado. */
export function DepositPolicy({ service, deposit, onChange }: DepositPolicyProps) {
  const isOptional = service.modalidad_sena === 'opcional'
  const showsAmount = service.modalidad_sena === 'obligatoria' || (isOptional && deposit.wantsOptionalDeposit)
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-canvas/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Wallet aria-hidden="true" className="size-4 text-brand" /> Seña
        </span>
        <Badge tone={service.modalidad_sena === 'sin_sena' ? 'neutral' : 'warning'}>{depositBadge(service)}</Badge>
      </div>
      {isOptional ? (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            checked={deposit.wantsOptionalDeposit}
            className="mt-0.5 size-4 accent-brand"
            onChange={(event) => onChange({ wantsOptionalDeposit: event.target.checked, amount: service.monto_sena })}
            type="checkbox"
          />
          <span>Solicitar una seña. El turno queda pendiente hasta que se registre y valide el pago.</span>
        </label>
      ) : (
        <p className="m-0 text-sm text-ink-soft">{NOTES[service.modalidad_sena]}</p>
      )}
      {showsAmount && (
        <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm font-semibold">Importe de la seña</span>
          <input
            className={`${inputClasses} min-h-10! max-w-40 py-1.5!`}
            max={service.precio}
            min={service.monto_sena}
            onChange={(event) => onChange({ ...deposit, amount: event.target.value })}
            required
            step="0.01"
            type="number"
            value={deposit.amount}
          />
          <small className="text-xs text-ink-soft">
            De {formatMoney(service.monto_sena)} a {formatMoney(service.precio)}
          </small>
        </label>
      )}
    </div>
  )
}
