import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { errorMessage } from '../../../shared/api/errors'
import { addDays, businessToday, formatLongDate } from '../../../shared/format/dates'
import { Alert } from '../../../shared/ui/Alert'
import { Button, ButtonLink } from '../../../shared/ui/Button'
import { Tooltip } from '../../../shared/ui/Tooltip'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { compactInputClasses } from '../../../shared/ui/styles'
import { ProfessionalFilter } from '../agenda/components/ProfessionalFilter'
import { ReceiptDrawer } from '../agenda/components/ReceiptDrawer'
import { TurnList } from '../agenda/components/TurnList'
import { useTurnOperations, type TurnOperations } from '../agenda/hooks/useTurnOperations'
import { countActive, TURN_STATES } from '../agenda/model/turns'
import { usePanelProfessionals, usePanelTurns } from '../api/queries'

/** Agenda del día en lista compacta, con filtros por estado y profesional (CU-06). */
export function AgendaPage() {
  const linkedDate = useSearchParams()[0].get('fecha')
  const [date, setDate] = useState(() => linkedDate || businessToday())
  // Un enlace con otra `?fecha=` (por ejemplo, desde un aviso) mueve la agenda aunque ya esté abierta.
  const [seenLinkedDate, setSeenLinkedDate] = useState(linkedDate)
  if (linkedDate !== seenLinkedDate) {
    setSeenLinkedDate(linkedDate)
    if (linkedDate) setDate(linkedDate)
  }
  const [state, setState] = useState('')
  const [professionalId, setProfessionalId] = useState<number>()
  const professionals = usePanelProfessionals().data ?? []
  const turnsQuery = usePanelTurns({ fecha: date, estado: state, profesional: professionalId })
  const turns = turnsQuery.data?.turnos ?? []
  const operations = useTurnOperations()
  const counts = countActive(turns)
  const hasTeam = professionals.length > 1

  return (
    <>
      <PageHeader
        description="Los turnos del día y todo lo que podés hacer con cada uno."
        eyebrow="Gestión diaria"
        title="Agenda"
      />
      {/* Barra de filtros en una sola fila: día, estado y profesional. */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card">
        <div className="flex items-center gap-2" data-tour="agenda-fecha">
          <Tooltip label="Día anterior">
            <Button aria-label="Día anterior" onClick={() => setDate(addDays(date, -1))} size="sm" variant="secondary">
              <ChevronLeft aria-hidden="true" className="size-4" />
            </Button>
          </Tooltip>
          <input
            aria-label="Fecha"
            className={compactInputClasses}
            onChange={(event) => setDate(event.target.value)}
            required
            type="date"
            value={date}
          />
          <Tooltip label="Día siguiente">
            <Button aria-label="Día siguiente" onClick={() => setDate(addDays(date, 1))} size="sm" variant="secondary">
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </Tooltip>
          <Button onClick={() => setDate(businessToday())} size="sm" variant="soft">
            Hoy
          </Button>
        </div>
        <select
          aria-label="Estado"
          className={compactInputClasses}
          data-tour="agenda-estado"
          onChange={(event) => setState(event.target.value)}
          value={state}
        >
          {TURN_STATES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        {hasTeam && (
          <div className="flex items-center gap-2 xl:ml-auto" data-tour="agenda-profesional">
            <ProfessionalFilter onChange={setProfessionalId} professionals={professionals} value={professionalId} />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2" data-tour="agenda-resumen">
        <div>
          <h2 className="m-0 text-lg font-bold first-letter:uppercase">{formatLongDate(date)}</h2>
          <p className="m-0 text-sm text-ink-soft">
            {turnsQuery.isFetching ? 'Actualizando…' : `${turns.length} ${turns.length === 1 ? 'turno' : 'turnos'}`}
          </p>
        </div>
        {!state && turns.length > 0 && (
          <p className="m-0 text-sm text-ink-soft">
            <strong className="text-accent">{counts.confirmed}</strong> confirmados ·{' '}
            <strong className="text-warning">{counts.pending}</strong> pendientes
          </p>
        )}
      </div>
      {Boolean(operations.error) && <Alert>{errorMessage(operations.error, 'No se pudo actualizar el turno.')}</Alert>}
      <AgendaBody hasTeam={hasTeam} operations={operations} query={turnsQuery} />
      <ReceiptDrawer operations={operations} />
    </>
  )
}

interface AgendaBodyProps {
  query: ReturnType<typeof usePanelTurns>
  operations: TurnOperations
  hasTeam: boolean
}

/** Lista de turnos, o el estado de error o de carga. */
function AgendaBody({ query, operations, hasTeam }: AgendaBodyProps) {
  const states = [
    [Boolean(query.error), <Alert key="error">{errorMessage(query.error, 'No se pudo cargar la agenda.')}</Alert>],
    [
      query.isPending,
      <EmptyState busy key="cargando">
        Cargando los turnos…
      </EmptyState>,
    ],
  ] as const
  const state = states.find(([applies]) => applies)
  return state ? (
    state[1]
  ) : (
    <TurnList
      empty={
        <EmptyState
          action={
            <ButtonLink size="sm" to="/panel/turnos/nuevo">
              <CalendarPlus aria-hidden="true" className="size-4" /> Crear turno
            </ButtonLink>
          }
          title="No hay turnos para este día"
        >
          Probá con otra fecha o filtro, o registrá una reserva manual.
        </EmptyState>
      }
      operations={operations}
      showProfessional={hasTeam}
      turns={query.data?.turnos ?? []}
    />
  )
}
