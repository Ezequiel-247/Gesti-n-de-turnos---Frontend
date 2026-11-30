import { createBrowserRouter } from 'react-router-dom'
import { HomePage } from '../features/home/pages/HomePage'
import { CancelBookingPage } from '../features/public-booking/pages/CancelBookingPage'
import { PublicBookingPage } from '../features/public-booking/pages/PublicBookingPage'
import { AppLayout } from '../layouts/AppLayout'
import { NotFoundPage } from '../shared/components/NotFoundPage'

/*
 * El panel se carga recién al entrar a /panel: quien solo reserva no descarga
 * su código. Cada pantalla del panel es además un archivo aparte.
 */
const panel = (load: () => Promise<{ Component: React.ComponentType }>) => ({ lazy: load })

export const router = createBrowserRouter([
  {
    path: '/turnos/:codigo/cancelar',
    element: <CancelBookingPage />,
  },
  {
    // El panel tiene su propio marco a pantalla completa.
    path: '/panel',
    ...panel(() => import('../features/panel/layouts/PanelLayout').then((m) => ({ Component: m.PanelLayout }))),
    children: [
      {
        index: true,
        ...panel(() => import('../features/panel/pages/TodayPage').then((m) => ({ Component: m.TodayPage }))),
      },
      {
        path: 'agenda',
        ...panel(() => import('../features/panel/pages/AgendaPage').then((m) => ({ Component: m.AgendaPage }))),
      },
      {
        path: 'turnos/nuevo',
        ...panel(() =>
          import('../features/panel/pages/CreateAppointmentPage').then((m) => ({ Component: m.CreateAppointmentPage })),
        ),
      },
      {
        path: 'turnos/:turnoId/reprogramar',
        ...panel(() => import('../features/panel/pages/ReschedulePage').then((m) => ({ Component: m.ReschedulePage }))),
      },
      {
        path: 'senas',
        ...panel(() => import('../features/panel/pages/DepositsPage').then((m) => ({ Component: m.DepositsPage }))),
      },
      {
        path: 'reportes',
        ...panel(() => import('../features/panel/pages/ReportsPage').then((m) => ({ Component: m.ReportsPage }))),
      },
      {
        path: 'servicios',
        ...panel(() => import('../features/panel/pages/ServicesPage').then((m) => ({ Component: m.ServicesPage }))),
      },
      {
        path: 'horarios',
        ...panel(() => import('../features/panel/pages/SchedulesPage').then((m) => ({ Component: m.SchedulesPage }))),
      },
      {
        path: 'profesionales',
        ...panel(() =>
          import('../features/panel/pages/ProfessionalsPage').then((m) => ({ Component: m.ProfessionalsPage })),
        ),
      },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/reservar', element: <PublicBookingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
