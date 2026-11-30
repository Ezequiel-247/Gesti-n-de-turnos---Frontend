import { CircleCheck, X } from 'lucide-react'
import { dismissToast, useToasts, type Toast } from './toast'

/**
 * Avisos de éxito arriba al centro. Cada uno se va solo cuando se vacía su
 * barra (unos 4 s); con el cursor encima la barra se frena.
 */
export function Toaster() {
  const toasts = useToasts()
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-60 flex flex-col items-center gap-2 px-4"
      role="status"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>
  )
}

function ToastCard({ toast }: { toast: Toast }) {
  return (
    <div className="group pointer-events-auto relative flex w-full max-w-md items-center gap-3 overflow-hidden rounded-2xl border border-accent/30 bg-[#eefaf6] py-3 pr-2 pl-4 shadow-raised motion-safe:animate-[toast-in_250ms_ease-out]">
      <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-accent" />
      <p className="m-0 flex-1 text-sm font-semibold text-ink">{toast.message}</p>
      <button
        aria-label="Cerrar aviso"
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-ink-soft hover:bg-white hover:text-ink"
        onClick={() => dismissToast(toast.id)}
        type="button"
      >
        <X className="size-4" />
      </button>
      <span
        aria-hidden="true"
        className="toast-timer absolute bottom-0 left-0 h-1 w-full origin-left animate-[toast-timer_4s_linear_forwards] bg-accent group-hover:[animation-play-state:paused]"
        onAnimationEnd={() => dismissToast(toast.id)}
      />
    </div>
  )
}
