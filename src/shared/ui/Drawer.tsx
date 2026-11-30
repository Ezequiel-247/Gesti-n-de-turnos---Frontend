import { HelpCircle, X } from 'lucide-react'
import { useId, useRef, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './styles'
import { Tooltip } from './Tooltip'
import { useModalBehavior } from './useModalBehavior'

const HEADER_BUTTON =
  'grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-ink-soft hover:bg-canvas hover:text-ink'

interface DrawerProps {
  title: string
  description?: string
  onClose: () => void
  /** Más ancho, para mostrar documentos o imágenes. */
  wide?: boolean
  /** Muestra un botón de ayuda que llama a esta función (p. ej., un recorrido guiado). */
  onHelp?: () => void
  children: ReactNode
}

/**
 * Panel lateral modal para crear o editar sin perder de vista la lista.
 * Se cierra con Esc, con la X o tocando fuera; al cerrarse, el foco vuelve
 * al botón que lo abrió. Se monta al abrirse: quien lo usa lo renderiza o no.
 */
export function Drawer({ title, description, onClose, wide = false, onHelp, children }: DrawerProps) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  // El foco arranca en el primer control del contenido, después de los botones del encabezado.
  useModalBehavior(panel, onClose, onHelp ? 2 : 1)

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        className="absolute inset-0 animate-[fade-in_150ms_ease-out] bg-ink/40"
        onClick={onClose}
      />
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className={cx(
          'relative flex h-full w-full animate-[slide-in_200ms_ease-out] flex-col bg-surface shadow-raised',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
        ref={panel}
        role="dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-xl font-bold" id={titleId}>
              {title}
            </h2>
            {description && <p className="m-0 text-sm text-ink-soft">{description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {onHelp && (
              <Tooltip label="Cómo se completa">
                <button
                  aria-label="Ver cómo se completa"
                  className={HEADER_BUTTON}
                  data-tour="drawer-ayuda"
                  onClick={onHelp}
                  type="button"
                >
                  <HelpCircle className="size-5" />
                </button>
              </Tooltip>
            )}
            <button aria-label="Cerrar" className={HEADER_BUTTON} onClick={onClose} type="button">
              <X className="size-5" />
            </button>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

interface DrawerFormProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  /** Botones fijos al pie del panel. */
  footer: ReactNode
  children: ReactNode
}

/** Formulario con cuerpo desplazable y acciones siempre visibles al pie. */
export function DrawerForm({ onSubmit, footer, children }: DrawerFormProps) {
  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">{children}</div>
      <div className="flex justify-end gap-2 border-t border-line bg-canvas/50 px-6 py-4">{footer}</div>
    </form>
  )
}
