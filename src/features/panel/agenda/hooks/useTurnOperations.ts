import type { TurnAction, TurnDetails } from '../../../../shared/types/contracts'
import { useConfirm } from '../../../../shared/ui/useConfirm'
import { useTurnAction } from '../../api/queries'
import { CONFIRMATION_QUESTIONS } from '../model/turns'
import { useReceiptPreview } from './useReceiptPreview'

/**
 * Acciones sobre turnos que comparten la Agenda y la pantalla Hoy: cambiar el
 * estado (con confirmación cuando corresponde) y ver el comprobante.
 */
export function useTurnOperations() {
  const action = useTurnAction()
  const receipt = useReceiptPreview()
  const confirm = useConfirm()

  /** Aplica la acción (preguntando antes si corresponde); `onDone` corre si salió bien. */
  async function run(turn: TurnDetails, chosen: TurnAction, onDone?: () => void) {
    const question = CONFIRMATION_QUESTIONS[chosen]
    if (!question || (await confirm(question))) {
      receipt.resetError()
      action.mutate({ turn, action: chosen }, { onSuccess: onDone })
    }
  }

  function previewReceipt(turn: TurnDetails) {
    action.reset()
    receipt.open(turn)
  }

  return {
    run,
    previewReceipt,
    preview: receipt.preview,
    closePreview: receipt.close,
    busyId: action.isPending ? action.variables?.turn.id : receipt.loadingTurnId,
    loadingReceiptId: receipt.loadingTurnId,
    error: action.error ?? receipt.error,
  }
}

export type TurnOperations = ReturnType<typeof useTurnOperations>
