import { Check, Download, Expand, Phone, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '../../../../shared/api/errors'
import { formatShortDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import type { TurnAction, TurnDetails } from '../../../../shared/types/contracts'
import { Alert } from '../../../../shared/ui/Alert'
import { Badge } from '../../../../shared/ui/Badge'
import { Button, ButtonAnchor } from '../../../../shared/ui/Button'
import { Drawer } from '../../../../shared/ui/Drawer'
import type { ReceiptPreview } from '../hooks/useReceiptPreview'
import type { TurnOperations } from '../hooks/useTurnOperations'
import { availableActions, DEPOSIT_TONES, depositStatus, receiptFileName } from '../model/turns'

/**
 * Panel lateral con el comprobante abierto, los datos del turno y, si espera
 * revisión, los botones para validar o rechazar la seña. Sin comprobante abierto
 * no muestra nada.
 */
export function ReceiptDrawer({ operations }: { operations: TurnOperations }) {
  return operations.preview ? <ReceiptPanel operations={operations} preview={operations.preview} /> : null
}

function ReceiptPanel({ operations, preview }: { operations: TurnOperations; preview: ReceiptPreview }) {
  const { turn, url, type } = preview
  const busy = operations.busyId === turn.id
  const decide = (action: TurnAction) => operations.run(turn, action, operations.closePreview)
  return (
    <Drawer
      description={`Turno #${turn.id} · ${depositStatus(turn).label}`}
      onClose={operations.closePreview}
      title={`Comprobante de ${clientName(turn)}`}
      wide
    >
      <div className="grid flex-1 items-start gap-5 overflow-y-auto px-6 py-5 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <ReceiptFile name={clientName(turn)} type={type} url={url} />
        <div className="flex flex-col gap-4">
          <TurnFacts turn={turn} />
          {Boolean(operations.error) && (
            <Alert>{errorMessage(operations.error, 'No se pudo actualizar el turno.')}</Alert>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-canvas/50 px-6 py-4">
        <ButtonAnchor download={receiptFileName(turn.id, type)} href={url} variant="secondary">
          <Download aria-hidden="true" className="size-4" /> Descargar
        </ButtonAnchor>
        {availableActions(turn).reviewReceipt && (
          <div className="ml-auto flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => decide('rechazar_comprobante')} variant="danger">
              <X aria-hidden="true" className="size-4" /> Rechazar
            </Button>
            <Button disabled={busy} onClick={() => decide('validar_sena')}>
              <Check aria-hidden="true" className="size-4" /> Validar seña
            </Button>
          </div>
        )}
      </div>
    </Drawer>
  )
}

/**
 * El archivo entero a la vista, sin recortes: alto como el panel y, si es una
 * imagen, se abre en tamaño real en otra pestaña al tocarla.
 */
function ReceiptFile({ url, type, name }: { url: string; type: string; name: string }) {
  return type === 'application/pdf' ? (
    <iframe
      className="h-[calc(100dvh-13rem)] w-full rounded-2xl border border-line bg-surface"
      src={url}
      title="Comprobante en PDF"
    />
  ) : (
    <a
      className="group relative grid place-items-center rounded-2xl border border-line bg-canvas p-3"
      href={url}
      rel="noreferrer"
      target="_blank"
      title="Abrir en tamaño real"
    >
      <img
        alt={`Comprobante de pago de ${name}`}
        className="max-h-[calc(100dvh-14rem)] w-auto max-w-full rounded-lg object-contain shadow-card"
        src={url}
      />
      <span className="absolute right-4 bottom-4 flex items-center gap-1 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
        <Expand aria-hidden="true" className="size-3.5" /> Ampliar
      </span>
    </a>
  )
}

function clientName(turn: TurnDetails): string {
  return turn.cliente ? `${turn.cliente.nombre} ${turn.cliente.apellido}` : 'el cliente'
}

/** Lo que hace falta para comparar el comprobante con el turno. */
function TurnFacts({ turn }: { turn: TurnDetails }) {
  const deposit = depositStatus(turn)
  return (
    <dl className="m-0 grid gap-x-6 gap-y-4 rounded-2xl border border-line p-5 max-sm:grid-cols-2">
      <Fact label="Seña a pagar">
        <span className="text-2xl font-bold tabular-nums">{formatMoney(turn.monto_sena)}</span>
      </Fact>
      <Fact label="Estado">
        <Badge tone={DEPOSIT_TONES[deposit.tone]}>{deposit.label}</Badge>
      </Fact>
      <Fact label="Turno">
        <span>
          {formatShortDate(turn.fecha)} · {turn.hora_inicio}
        </span>
      </Fact>
      <Fact label="Servicio">
        {turn.servicio.nombre} con {turn.profesional.nombre}
      </Fact>
      <Fact label="Cliente">
        <span>{clientName(turn)}</span>
        {turn.cliente && (
          <a
            className="flex w-fit items-center gap-1.5 text-sm text-ink-soft no-underline hover:text-brand"
            href={`tel:${turn.cliente.telefono}`}
          >
            <Phone aria-hidden="true" className="size-3.5" /> {turn.cliente.telefono}
          </a>
        )}
      </Fact>
      <Fact label="Total del servicio">
        <span className="tabular-nums">{formatMoney(turn.precio_cobrado)}</span>
      </Fact>
    </dl>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-bold tracking-widest text-ink-soft uppercase">{label}</dt>
      <dd className="m-0 flex flex-col gap-0.5 font-semibold">{children}</dd>
    </div>
  )
}
