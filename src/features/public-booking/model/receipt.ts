import type { TurnDetails } from '../../../shared/types/contracts'

export const MAX_RECEIPT_SIZE = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png'])

function extensionOf(fileName: string): string {
  return fileName.slice(fileName.lastIndexOf('.')).toLowerCase()
}

const FILE_RULES: { fails: (file: File) => boolean; message: string }[] = [
  {
    fails: (file) => !ALLOWED_EXTENSIONS.has(extensionOf(file.name)),
    message: 'El comprobante debe ser PDF, JPG/JPEG o PNG.',
  },
  {
    fails: (file) => file.size === 0 || file.size > MAX_RECEIPT_SIZE,
    message: 'El archivo debe pesar más de 0 y hasta 10 MB.',
  },
]

/**
 * Motivo por el que el archivo no se puede enviar, o vacío si es válido.
 * El backend vuelve a validar tipo, firma y tamaño (RF-05).
 */
export function receiptFileProblem(file?: File): string {
  const problem = file ? FILE_RULES.find((rule) => rule.fails(file))?.message : 'Elegí un archivo para adjuntar.'
  return problem ?? ''
}

/** El turno espera un comprobante: pendiente, con seña y sin validar. */
export function acceptsReceipt(turn: TurnDetails): boolean {
  return turn.estado === 'pendiente' && Number(turn.monto_sena) > 0 && !turn.sena_recibida
}

const RECEIPT_HINTS: Record<string, string> = {
  recibido: 'El comprobante está enviado y pendiente de revisión. Podés reemplazarlo si hace falta.',
  rechazado: 'El comprobante anterior fue rechazado. Adjuntá uno nuevo para que el negocio lo revise.',
}

/** Explicación del estado del comprobante para el cliente. */
export function receiptHint(turn: TurnDetails): string {
  return (
    RECEIPT_HINTS[turn.estado_comprobante] ?? 'La reserva queda pendiente hasta que el negocio revise el comprobante.'
  )
}
