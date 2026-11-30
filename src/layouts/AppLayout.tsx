import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { cx } from '../shared/ui/styles'

const NAV = [
  { to: '/reservar', label: 'Reservar' },
  { to: '/panel', label: 'Panel' },
]

/** Marco de la portada y de las páginas sueltas; la reserva tiene el suyo. */
export function AppLayout() {
  const { pathname } = useLocation()

  return pathname === '/reservar' ? (
    <Outlet />
  ) : (
    <div className="flex min-h-dvh flex-col bg-canvas font-sans text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link aria-label="Turnos, inicio" className="flex items-center gap-3 text-ink no-underline" to="/">
            <span className="grid size-10 place-items-center rounded-xl bg-linear-to-br from-brand to-[#6d5cf0] text-lg font-bold text-white shadow-raised">
              T
            </span>
            <span className="flex flex-col leading-tight">
              <strong>Turnos</strong>
              <small className="text-xs text-ink-soft">Gestión simple</small>
            </span>
          </Link>
          <nav aria-label="Navegación principal" className="flex gap-1">
            {NAV.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  cx(
                    'rounded-lg px-3 py-2 text-sm font-semibold no-underline transition-colors',
                    isActive ? 'bg-brand-soft text-brand' : 'text-ink-soft hover:bg-brand-soft hover:text-brand',
                  )
                }
                key={item.to}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-sm text-ink-soft sm:flex-row sm:justify-between sm:px-6">
          <span>Proyecto de portfolio · Sistema de gestión de turnos</span>
          <span>React · TypeScript · Django</span>
        </div>
      </footer>
    </div>
  )
}
