import {
  BarChart3,
  CalendarDays,
  Clock,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Scissors,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { errorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/ui/Alert'
import { ButtonLink } from '../../../shared/ui/Button'
import { cx } from '../../../shared/ui/styles'
import { Tooltip } from '../../../shared/ui/Tooltip'
import { usePublicServices } from '../../public-booking/api/queries'
import { NoticesButton } from '../notices/components/Notices'
import { startTour, tourForPath, type TourId } from '../tour/panelTour'
import { useFirstVisitTour } from '../tour/useFirstVisitTour'
import { LoginScreen } from '../session/LoginScreen'
import { usePanelSession, type PanelUser } from '../session/useSession'

/** `tour` identifica el ítem en el recorrido guiado (`data-tour`). */
const NAVIGATION: { label: string; to: string; icon: LucideIcon; tour: string; end?: boolean }[] = [
  { label: 'Hoy', to: '/panel', icon: LayoutDashboard, tour: 'nav-hoy', end: true },
  { label: 'Agenda', to: '/panel/agenda', icon: CalendarDays, tour: 'nav-agenda' },
  { label: 'Señas', to: '/panel/senas', icon: Wallet, tour: 'nav-senas' },
  { label: 'Profesionales', to: '/panel/profesionales', icon: Users, tour: 'nav-profesionales' },
  { label: 'Servicios', to: '/panel/servicios', icon: Scissors, tour: 'nav-servicios' },
  { label: 'Horarios', to: '/panel/horarios', icon: Clock, tour: 'nav-horarios' },
  { label: 'Reportes', to: '/panel/reportes', icon: BarChart3, tour: 'nav-reportes' },
]

/** Estructura del panel: exige sesión y muestra la navegación (RF-10). */
export function PanelLayout() {
  const { session, login, logout } = usePanelSession()
  const user = session.data
  return user ? (
    <PanelShell logoutError={logout.error} onSignOut={() => logout.mutate()} user={user} />
  ) : (
    <LoginScreen login={login} session={session} />
  )
}

interface PanelShellProps {
  user: PanelUser
  logoutError: unknown
  onSignOut: () => void
}

/** Marco a pantalla completa: menú lateral, barra superior y contenido. */
function PanelShell({ user, logoutError, onSignOut }: PanelShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const business = usePublicServices().data?.negocio ?? null
  const businessName = business?.nombre || 'Mi negocio'
  const tour = tourForPath(useLocation().pathname)
  useFirstVisitTour(tour, 900)
  return (
    <div className="flex min-h-dvh bg-canvas font-sans text-ink">
      {menuOpen && (
        <button
          aria-label="Cerrar menú"
          className="fixed inset-0 z-30 cursor-pointer bg-ink/40 lg:hidden"
          onClick={() => setMenuOpen(false)}
          type="button"
        />
      )}
      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-linear-to-b from-[#1d1760] to-[#120e3d] text-white transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
          menuOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <SidebarGlow />
        <div className="relative flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Link className="flex min-w-0 flex-1 items-center gap-3 text-white no-underline" title="Ir al inicio" to="/">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-lg font-bold text-brand shadow-raised">
              {businessName[0].toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <strong className="truncate">{businessName}</strong>
              <small className="text-xs text-white/60">Panel de gestión</small>
            </span>
          </Link>
          <button
            aria-label="Cerrar menú"
            className="grid size-9 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setMenuOpen(false)}
            type="button"
          >
            <X className="size-5" />
          </button>
        </div>
        <nav aria-label="Panel del negocio" className="relative flex flex-1 flex-col gap-1 p-3">
          {NAVIGATION.map(({ label, to, icon: Icon, tour, end }) => (
            <NavLink
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold no-underline transition-colors',
                  isActive ? 'bg-white text-brand shadow-raised' : 'text-white/70 hover:bg-white/10 hover:text-white',
                )
              }
              data-tour={tour}
              end={end}
              key={to}
              onClick={() => setMenuOpen(false)}
              to={to}
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <AccountBox onSignOut={onSignOut} user={user} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
          <button
            aria-label="Abrir menú"
            className="grid size-10 cursor-pointer place-items-center rounded-xl border border-line bg-surface text-ink lg:hidden"
            onClick={() => setMenuOpen(true)}
            type="button"
          >
            <Menu className="size-5" />
          </button>
          <Link
            className="hidden items-center gap-1.5 text-sm font-semibold text-ink-soft no-underline hover:text-brand sm:flex"
            data-tour="pagina-reservas"
            target="_blank"
            to="/reservar"
          >
            Ver página de reservas <ExternalLink aria-hidden="true" className="size-4" />
          </Link>
          <div className="ml-auto flex items-center gap-3">
            {tour && <TourButton tour={tour} />}
            <span className="flex" data-tour="notificaciones">
              <NoticesButton />
            </span>
            <ButtonLink data-tour="nuevo-turno" size="sm" to="/panel/turnos/nuevo">
              <Plus aria-hidden="true" className="size-4" /> Nuevo turno
            </ButtonLink>
          </div>
        </header>
        <main className="flex w-full flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 2xl:px-12">
          {Boolean(logoutError) && <Alert>{errorMessage(logoutError, 'No se pudo cerrar sesión.')}</Alert>}
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function AccountBox({ user, onSignOut }: { user: PanelUser; onSignOut: () => void }) {
  return (
    <div className="relative flex items-center gap-3 border-t border-white/10 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent">
        {user.nombre.slice(0, 1).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <strong className="truncate text-sm">{user.nombre}</strong>
        <small className="truncate text-xs text-white/60">{user.email}</small>
      </span>
      <Tooltip label="Cerrar sesión" side="top">
        <button
          aria-label="Cerrar sesión"
          className="grid size-9 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          onClick={onSignOut}
          type="button"
        >
          <LogOut aria-hidden="true" className="size-4" />
        </button>
      </Tooltip>
    </div>
  )
}

/** Brillos suaves de fondo para que el menú oscuro no quede plano. */
function SidebarGlow() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="absolute -top-24 -right-24 size-64 rounded-full bg-brand/40 blur-3xl" />
      <span className="absolute -bottom-24 -left-20 size-56 rounded-full bg-accent/20 blur-3xl" />
    </span>
  )
}

/** Botón para ver el recorrido de la sección abierta. */
function TourButton({ tour }: { tour: TourId }) {
  return (
    <Tooltip label="Cómo se usa esta sección">
      <button
        aria-label="Ver cómo se usa esta sección"
        className="grid size-10 cursor-pointer place-items-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:border-brand/40 hover:text-brand"
        data-tour="tour"
        onClick={() => startTour(tour)}
        type="button"
      >
        <HelpCircle aria-hidden="true" className="size-5" />
      </button>
    </Tooltip>
  )
}
