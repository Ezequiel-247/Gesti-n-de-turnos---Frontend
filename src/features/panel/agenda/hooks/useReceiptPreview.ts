import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { TurnDetails } from '../../../../shared/types/contracts'
import { downloadTurnReceipt } from '../../api/turns.api'
import { previewableType } from '../model/turns'

export interface ReceiptPreview {
  url: string
  type: string
  turn: TurnDetails
}

/** Descarga el comprobante y exige un formato que el navegador pueda mostrar. */
async function fetchPreviewableReceipt(turn: TurnDetails): Promise<ReceiptPreview> {
  const receipt = await downloadTurnReceipt(turn.id)
  const type = previewableType(receipt.type)
  if (!type) {
    throw new Error('El formato del comprobante no se puede previsualizar.')
  }
  return { url: URL.createObjectURL(receipt), type, turn }
}

/** Abre el comprobante de un turno y libera la URL del archivo al cerrarlo. */
export function useReceiptPreview() {
  const [preview, setPreview] = useState<ReceiptPreview>()
  const download = useMutation({ mutationFn: fetchPreviewableReceipt, onSuccess: setPreview })
  const close = () => setPreview(undefined)

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url)
    },
    [preview],
  )

  return {
    preview,
    open: (turn: TurnDetails) => download.mutate(turn),
    close,
    loadingTurnId: download.isPending ? download.variables?.id : undefined,
    error: download.error,
    resetError: download.reset,
  }
}
