import { ArrowLeft, Lock, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { Field } from '../../../shared/ui/Field'
import { TextInput } from '../../../shared/ui/TextInput'
import { usePublicServices } from '../../public-booking/api/queries'
import type { usePanelSession } from './useSession'

type Session = ReturnType<typeof usePanelSession>

/** Pantalla sin sesión: verificando, error al verificar o formulario de ingreso. */
export function LoginScreen({ session, login }: Pick<Session, 'session' | 'login'>) {
  const businessName = usePublicServices().data?.negocio?.nombre || 'Mi negocio'
  const states = [
    [
      session.isPending,
      <EmptyState busy key="verificando">
        Verificando sesión…
      </EmptyState>,
    ],
    [Boolean(session.error), <SessionError error={session.error} key="error" onRetry={() => void session.refetch()} />],
  ] as const
  const state = states.find(([applies]) => applies)
  return (
    <div className="grid min-h-dvh bg-canvas font-sans text-ink lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden lg:block">
        <img
          alt="Reloj, planta y agenda abierta para organizar turnos"
          className="absolute inset-0 size-full object-cover"
          src="/images/login-turnos.jpeg"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgb(31_21_128/70%))]" />
        <p className="absolute right-10 bottom-10 left-10 m-0 text-2xl font-bold text-white">
          Tu agenda, tus clientes y tus señas, en un solo lugar.
        </p>
      </aside>
      <main className="flex items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-md flex-col gap-6">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand text-xl font-bold text-white shadow-raised">
              {businessName[0].toUpperCase()}
            </span>
            <span className="flex flex-col leading-tight">
              <strong className="text-lg">{businessName}</strong>
              <small className="text-sm text-ink-soft">Panel de gestión</small>
            </span>
          </div>
          {state ? state[1] : <LoginForm login={login} />}
          <Link
            className="flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft no-underline hover:text-brand"
            to="/"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> Volver al inicio
          </Link>
        </div>
      </main>
    </div>
  )
}

function SessionError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert>{errorMessage(error, 'No se pudo verificar la sesión.')}</Alert>
      <Button onClick={onRetry} variant="secondary">
        Reintentar
      </Button>
    </div>
  )
}

function LoginForm({ login }: Pick<Session, 'login'>) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    login.mutate({ email, password }, { onSettled: () => setPassword('') })
  }

  return (
    <div className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl font-bold tracking-tight">Iniciar sesión</h1>
        <p className="m-0 text-sm text-ink-soft">Ingresá con la cuenta del negocio para ver tu agenda.</p>
      </div>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field label="Email">
          <TextInput
            autoComplete="username"
            icon={Mail}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </Field>
        <Field label="Contraseña">
          <TextInput
            autoComplete="current-password"
            icon={Lock}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </Field>
        {login.error && <Alert>{errorMessage(login.error, 'No se pudo iniciar sesión.')}</Alert>}
        <Button disabled={login.isPending} type="submit">
          {login.isPending ? 'Ingresando…' : 'Ingresar al panel'}
        </Button>
      </form>
    </div>
  )
}
