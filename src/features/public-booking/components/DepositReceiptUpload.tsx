import { FileCheck2, Upload } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../../shared/api/errors'
import type { TurnDetails } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { useUploadReceipt } from '../api/queries'
import { acceptsReceipt, receiptFileProblem, receiptHint } from '../model/receipt'

interface DepositReceiptUploadProps {
  code: string
  turn: TurnDetails
  onUploaded: (turn: TurnDetails) => void
}

/** Carga del comprobante de seña mientras el turno lo espera (CU-02). */
export function DepositReceiptUpload({ code, turn, onUploaded }: DepositReceiptUploadProps) {
  return acceptsReceipt(turn) ? <ReceiptForm code={code} onUploaded={onUploaded} turn={turn} /> : null
}

function ReceiptForm({ code, turn, onUploaded }: DepositReceiptUploadProps) {
  const [file, setFile] = useState<File>()
  const [problem, setProblem] = useState('')
  const [inputKey, setInputKey] = useState(0)
  const upload = useUploadReceipt(code)

  function choose(chosen?: File) {
    setFile(chosen)
    setProblem('')
    upload.reset()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = receiptFileProblem(file)
    setProblem(found)
    if (file && !found) {
      upload.mutate(file, {
        onSuccess: ({ turno }) => {
          onUploaded(turno)
          setFile(undefined)
          setInputKey((key) => key + 1)
        },
      })
    }
  }

  const error = problem || (upload.error ? errorMessage(upload.error, 'No se pudo enviar el comprobante.') : '')
  return (
    <Card className="flex flex-col gap-3 sm:p-5">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-lg font-bold">
          {turn.comprobante_adjunto ? 'Reemplazar comprobante' : 'Adjuntá el comprobante de la seña'}
        </h2>
        <p className="m-0 text-sm leading-relaxed text-ink-soft">{receiptHint(turn)}</p>
      </div>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-field bg-canvas px-4 py-5 text-center hover:border-brand lg:flex-row lg:gap-3 lg:py-3 lg:text-left">
          {file ? (
            <FileCheck2 aria-hidden="true" className="size-7 shrink-0 text-success" />
          ) : (
            <Upload aria-hidden="true" className="size-7 shrink-0 text-brand" />
          )}
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-ink">
              {file ? file.name : 'Tocá para elegir un archivo'}
            </span>
            <span className="text-xs text-ink-soft">PDF, JPG o PNG · hasta 10 MB</span>
          </span>
          <input
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            aria-label="Archivo del comprobante"
            className="sr-only"
            key={inputKey}
            onChange={(event) => choose(event.target.files?.[0])}
            type="file"
          />
        </label>
        {error && <Alert>{error}</Alert>}
        {upload.data && <Alert tone="success">{upload.data.detail}</Alert>}
        <Button disabled={upload.isPending || !file} type="submit">
          {upload.isPending ? 'Enviando…' : 'Enviar comprobante'}
        </Button>
      </form>
    </Card>
  )
}
