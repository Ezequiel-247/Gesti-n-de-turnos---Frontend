import { ArrowLeft } from 'lucide-react'
import { ButtonLink } from '../ui/Button'

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-20 sm:px-6">
      <p className="m-0 text-xs font-bold tracking-widest text-brand uppercase">Error 404</p>
      <h1 className="m-0 text-4xl font-extrabold tracking-tight">No encontramos esa página.</h1>
      <ButtonLink to="/" variant="soft">
        <ArrowLeft aria-hidden="true" className="size-4" /> Volver al inicio
      </ButtonLink>
    </section>
  )
}
