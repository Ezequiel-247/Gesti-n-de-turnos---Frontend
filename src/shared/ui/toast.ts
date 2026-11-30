import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  message: string
}

/** Como mucho se ven tantos avisos a la vez; el más viejo se va primero. */
const MAX_VISIBLE = 3

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()

function publish(next: Toast[]) {
  toasts = next
  listeners.forEach((listener) => listener())
}

/** Muestra un aviso de éxito. Se puede llamar desde fuera de React. */
export function showToast(message: string): void {
  publish([...toasts, { id: nextId++, message }].slice(-MAX_VISIBLE))
}

/** Quita un aviso (al tocar la X o cuando se vacía su barra). */
export function dismissToast(id: number): void {
  publish(toasts.filter((toast) => toast.id !== id))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Avisos visibles, del más viejo al más nuevo. */
export function useToasts(): Toast[] {
  return useSyncExternalStore(subscribe, () => toasts)
}
