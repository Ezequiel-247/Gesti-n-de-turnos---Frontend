import type { LucideIcon } from 'lucide-react'
import type { InputHTMLAttributes } from 'react'
import { cx, inputClasses } from './styles'

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Ícono decorativo a la izquierda, que indica qué dato va en el campo. */
  icon?: LucideIcon
}

/** Campo de texto con el aspecto del sistema y un ícono opcional. */
export function TextInput({ icon: Icon, className, ...props }: TextInputProps) {
  return (
    <span className="relative block">
      {Icon && (
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-soft"
        />
      )}
      <input className={cx(inputClasses, Icon && 'pl-11', className)} {...props} />
    </span>
  )
}
