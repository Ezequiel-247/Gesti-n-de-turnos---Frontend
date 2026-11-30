import { CircleHelp, TriangleAlert } from 'lucide-react'
import { useCallback, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button'
import { cx } from './styles'
import { ConfirmContext, type Confirm, type ConfirmRequest } from './useConfirm'
import { useModalBehavior } from './useModalBehavior'

interface Pending {
  request: ConfirmRequest
  answer: (confirmed: boolean) => void
}

/** Da `useConfirm` a toda la app y muestra la pregunta abierta, de a una. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null)
  const confirm = useCallback<Confirm>(
    (request) => new Promise((resolve) => setPending({ request, answer: resolve })),
    [],
  )

  function finish(confirmed: boolean) {
    pending?.answer(confirmed)
    setPending(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && <ConfirmDialog onAnswer={finish} request={pending.request} />}
    </ConfirmContext.Provider>
  )
}

const TONES = {
  danger: { icon: TriangleAlert, badge: 'bg-danger-soft text-danger', button: 'danger' },
  brand: { icon: CircleHelp, badge: 'bg-brand-soft text-brand', button: 'primary' },
} as const

function ConfirmDialog({ request, onAnswer }: { request: ConfirmRequest; onAnswer: (confirmed: boolean) => void }) {
  const titleId = useId()
  const messageId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const tone = TONES[request.tone ?? 'brand']
  const Icon = tone.icon
  useModalBehavior(panel, () => onAnswer(false), 0)

  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 animate-[fade-in_150ms_ease-out] bg-ink/40"
        onClick={() => onAnswer(false)}
      />
      <div
        aria-describedby={request.message ? messageId : undefined}
        aria-labelledby={titleId}
        aria-modal="true"
        className="relative flex w-full max-w-md animate-[pop-in_180ms_ease-out] flex-col overflow-hidden rounded-3xl bg-surface shadow-raised"
        ref={panel}
        role="alertdialog"
      >
        <div className="flex gap-4 px-6 pt-6 pb-5">
          <span aria-hidden="true" className={cx('grid size-12 shrink-0 place-items-center rounded-2xl', tone.badge)}>
            <Icon className="size-6" />
          </span>
          <div className="flex flex-col gap-1.5 pt-1">
            <h2 className="m-0 text-lg font-bold" id={titleId}>
              {request.title}
            </h2>
            {request.message && (
              <p className="m-0 text-sm leading-relaxed text-ink-soft" id={messageId}>
                {request.message}
              </p>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-line bg-canvas/50 px-6 py-4">
          <Button onClick={() => onAnswer(false)} variant="secondary">
            Volver
          </Button>
          <Button onClick={() => onAnswer(true)} variant={tone.button}>
            {request.confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
