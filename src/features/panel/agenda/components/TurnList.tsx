import type { ReactNode } from 'react'
import type { TurnDetails } from '../../../../shared/types/contracts'
import type { TurnOperations } from '../hooks/useTurnOperations'
import { TurnRow } from './TurnRow'

interface TurnListProps {
  turns: TurnDetails[]
  operations: TurnOperations
  showDate?: boolean
  showProfessional?: boolean
  /** Contenido a mostrar si no hay turnos. */
  empty: ReactNode
}

/** Lista compacta de turnos dentro de una tarjeta. */
export function TurnList({ turns, operations, showDate, showProfessional, empty }: TurnListProps) {
  return turns.length === 0 ? (
    empty
  ) : (
    <ul className="m-0 overflow-hidden rounded-2xl border border-line bg-surface p-0 shadow-card">
      {turns.map((turn) => (
        <TurnRow
          key={turn.id}
          operations={operations}
          showDate={showDate}
          showProfessional={showProfessional}
          turn={turn}
        />
      ))}
    </ul>
  )
}
