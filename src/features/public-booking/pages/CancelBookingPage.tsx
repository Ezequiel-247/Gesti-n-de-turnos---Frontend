import { CalendarX2 } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../../shared/api/errors'
import type { TurnDetails } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button, ButtonAnchor, ButtonLink } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { useCancelPublicTurn, usePublicTurn } from '../api/queries'
import { BookingFrame } from '../components/BookingFrame'
import { DepositReceiptUpload } from '../components/DepositReceiptUpload'
import { TurnTicket } from '../components/TurnTicket'

/** Acceso público al turno con su código: detalle, comprobante y cancelación (CU-04). */
export function CancelBookingPage() {
  const { codigo = '' } = useParams()
  const turnQuery = usePublicTurn(codigo)
  const cancel = useCancelPublicTurn(codigo)
  const states = [
    [!codigo, <Alert key="sin-codigo">Falta el código de acceso al turno.</Alert>],
    [
      turnQuery.isPending,
      <EmptyState busy key="cargando">
        Buscando tu reserva…
      </EmptyState>,
    ],
    [
      Boolean(turnQuery.error),
      <Alert key="error" title="No encontramos la reserva.">
        {errorMessage(turnQuery.error, 'Revisá que el enlace o el código sean correctos.')}
      </Alert>,
    ],
  ] as const
  const state = states.find(([applies]) => applies)

  return (
    <BookingFrame>
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-2">
          <p className="m-0 text-xs font-bold tracking-widest text-brand uppercase">Mi reserva</p>
          <h1 className="m-0 text-3xl font-bold tracking-tight">
            {cancel.isSuccess ? 'Tu turno fue cancelado' : 'Detalle de tu turno'}
          </h1>
        </div>
        {state ? state[1] : turnQuery.data && <TurnAccess cancel={cancel} code={codigo} turn={turnQuery.data} />}
      </main>
    </BookingFrame>
  )
}

interface TurnAccessProps {
  code: string
  turn: TurnDetails
  cancel: ReturnType<typeof useCancelPublicTurn>
}

function TurnAccess({ code, turn, cancel }: TurnAccessProps) {
  return (
    <>
      <TurnTicket turn={turn} />
      <DepositReceiptUpload code={code} onUploaded={() => undefined} turn={turn} />
      {cancel.isSuccess ? <CancelledNotice /> : <CancelPanel cancel={cancel} turn={turn} />}
    </>
  )
}

function CancelledNotice() {
  return (
    <Alert tone="success" title="El horario quedó libre.">
      Cancelar no genera una devolución automática. Si pagaste una seña, coordiná su tratamiento con el negocio.
    </Alert>
  )
}

const CANCELLABLE = new Set(['pendiente', 'confirmado'])

function CancelPanel({ cancel, turn }: { cancel: ReturnType<typeof useCancelPublicTurn>; turn: TurnDetails }) {
  const contact = cancel.error instanceof ApiError ? cancel.error.contact : undefined
  return CANCELLABLE.has(turn.estado) ? (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-lg font-bold">¿Necesitás cancelar?</h2>
        <p className="m-0 text-sm leading-relaxed text-ink-soft">
          Podés hacerlo online si todavía estás dentro del plazo que fijó el negocio. Si ya pasó, te mostramos cómo
          contactarlo.
        </p>
      </div>
      {cancel.error && (
        <Alert title={errorMessage(cancel.error, 'No se pudo cancelar el turno.')}>
          {contact && (
            <span className="mt-2 flex flex-wrap gap-2">
              {contact.telefono && (
                <ButtonAnchor href={`tel:${contact.telefono}`} size="sm" variant="secondary">
                  Llamar al negocio
                </ButtonAnchor>
              )}
              {contact.email && (
                <ButtonAnchor href={`mailto:${contact.email}`} size="sm" variant="secondary">
                  Escribir por email
                </ButtonAnchor>
              )}
            </span>
          )}
        </Alert>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button disabled={cancel.isPending} onClick={() => cancel.mutate()} variant="danger">
          <CalendarX2 aria-hidden="true" className="size-5" />
          {cancel.isPending ? 'Cancelando…' : 'Cancelar mi turno'}
        </Button>
        <ButtonLink to="/" variant="secondary">
          Mantener mi turno
        </ButtonLink>
      </div>
    </Card>
  ) : null
}
