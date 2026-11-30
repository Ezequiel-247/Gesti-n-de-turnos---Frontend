import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { errorMessage } from '../../../shared/api/errors'
import { addDays, businessToday } from '../../../shared/format/dates'
import type { TurnDetails } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { FILTER_TRACK, filterChip, filterCount } from '../../../shared/ui/styles'
import { ReceiptDrawer } from '../agenda/components/ReceiptDrawer'
import { useTurnOperations, type TurnOperations } from '../agenda/hooks/useTurnOperations'
import { usePanelProfessionals, usePanelTurns } from '../api/queries'
import { DepositCard } from '../deposits/components/DepositCard'
import { DEPOSIT_RANGE, DEPOSIT_TABS, depositsIn, type DepositTab } from '../deposits/model/deposits'

/** Señas y comprobantes de los clientes: revisar, validar o rechazar (CU-02). */
export function DepositsPage() {
  const today = businessToday()
  const query = usePanelTurns({
    desde: addDays(today, -DEPOSIT_RANGE.pastDays),
    hasta: addDays(today, DEPOSIT_RANGE.futureDays),
  })
  const turns = query.data?.turnos ?? []
  const [params] = useSearchParams()
  const [tab, setTab] = useState(
    () => DEPOSIT_TABS.find((item) => item.id === params.get('pestana')) ?? DEPOSIT_TABS[0],
  )
  const operations = useTurnOperations()
  const hasTeam = (usePanelProfessionals().data ?? []).length > 1

  return (
    <>
      <PageHeader
        description={`Comprobantes que mandaron los clientes, de turnos desde hace ${DEPOSIT_RANGE.pastDays} días hasta dentro de ${DEPOSIT_RANGE.futureDays}. Abrí uno para compararlo con el turno y validar o rechazar la seña.`}
        eyebrow="Cobros"
        title="Señas"
      />
      <div aria-label="Situación de la seña" className={FILTER_TRACK} data-tour="senas-pestanas" role="tablist">
        {DEPOSIT_TABS.map((item) => (
          <TabButton
            active={item.id === tab.id}
            count={depositsIn(turns, item).length}
            key={item.id}
            onSelect={() => setTab(item)}
            tab={item}
          />
        ))}
      </div>
      {Boolean(operations.error) && !operations.preview && (
        <Alert>{errorMessage(operations.error, 'No se pudo abrir el comprobante.')}</Alert>
      )}
      <div aria-labelledby={`tab-${tab.id}`} id="deposits-panel" role="tabpanel">
        <DepositsBody operations={operations} query={query} showProfessional={hasTeam} tab={tab} turns={turns} />
      </div>
      <ReceiptDrawer operations={operations} />
    </>
  )
}

interface TabButtonProps {
  tab: DepositTab
  count: number
  active: boolean
  onSelect: () => void
}

function TabButton({ tab, count, active, onSelect }: TabButtonProps) {
  return (
    <button
      aria-controls="deposits-panel"
      aria-selected={active}
      className={filterChip(active)}
      id={`tab-${tab.id}`}
      onClick={onSelect}
      role="tab"
      type="button"
    >
      {tab.label}
      <span className={filterCount(active)}>{count}</span>
    </button>
  )
}

interface DepositsBodyProps {
  query: ReturnType<typeof usePanelTurns>
  turns: TurnDetails[]
  tab: DepositTab
  operations: TurnOperations
  showProfessional: boolean
}

/** Las tarjetas de la pestaña, o el estado de carga, error o vacío. */
function DepositsBody({ query, turns, tab, operations, showProfessional }: DepositsBodyProps) {
  const visible = depositsIn(turns, tab)
  const states = [
    [
      query.isPending,
      <EmptyState busy key="cargando">
        Cargando señas…
      </EmptyState>,
    ],
    [
      Boolean(query.error),
      <EmptyState
        action={
          <Button onClick={() => void query.refetch()} variant="secondary">
            Reintentar
          </Button>
        }
        key="error"
        title="No se pudieron cargar las señas"
      >
        {errorMessage(query.error, 'No se pudieron cargar las señas.')}
      </EmptyState>,
    ],
    [visible.length === 0, <EmptyState key="vacio">{tab.empty}</EmptyState>],
  ] as const
  const state = states.find(([applies]) => applies)
  return state ? (
    state[1]
  ) : (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {visible.map((turn) => (
        <DepositCard key={turn.id} operations={operations} showProfessional={showProfessional} turn={turn} />
      ))}
    </div>
  )
}
