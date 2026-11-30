import { ArrowRight, CalendarCheck, CheckCircle2, FileClock, Wallet } from 'lucide-react'
import { errorMessage } from '../../../shared/api/errors'
import { addDays, businessNowTime, businessToday, formatLongDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert } from '../../../shared/ui/Alert'
import { ButtonLink } from '../../../shared/ui/Button'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { MetricCard } from '../../../shared/ui/MetricCard'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { usePublicServices } from '../../public-booking/api/queries'
import { ReceiptDrawer } from '../agenda/components/ReceiptDrawer'
import { TurnList } from '../agenda/components/TurnList'
import { useTurnOperations } from '../agenda/hooks/useTurnOperations'
import { receiptsToReview, upcomingTurns } from '../agenda/model/turns'
import { useDailyReport, usePanelProfessionals, usePanelTurns } from '../api/queries'
import { SetupChecklist } from '../notices/components/Notices'

/** Los comprobantes se buscan en este horizonte: la seña suele pagarse días antes. */
const RECEIPT_HORIZON_DAYS = 30

/** Pantalla inicial del panel: qué pasa hoy y qué hay que resolver (CU-06, CU-07). */
export function TodayPage() {
  const today = businessToday()
  const businessName = usePublicServices().data?.negocio?.nombre
  const todayQuery = usePanelTurns({ fecha: today })
  const pendingQuery = usePanelTurns({ desde: today, hasta: addDays(today, RECEIPT_HORIZON_DAYS), estado: 'pendiente' })
  const report = useDailyReport(today).data
  const hasTeam = (usePanelProfessionals().data ?? []).length > 1
  const operations = useTurnOperations()
  const todayTurns = todayQuery.data?.turnos ?? []
  const toReview = receiptsToReview(pendingQuery.data?.turnos ?? [])
  const upcoming = upcomingTurns(todayTurns, businessNowTime())

  return (
    <>
      <PageHeader
        actions={
          <ButtonLink data-tour="ver-agenda" to="/panel/agenda" variant="secondary">
            Ver agenda completa <ArrowRight aria-hidden="true" className="size-4" />
          </ButtonLink>
        }
        description={businessName ? `Así viene el día en ${businessName}.` : 'Así viene el día.'}
        eyebrow={formatLongDate(today)}
        title="Hoy"
      />
      <SetupChecklist />
      <section
        aria-label="Resumen del día"
        data-tour="hoy-resumen"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          icon={CalendarCheck}
          label="Turnos hoy"
          tone="brand"
          value={report?.cantidad_turnos ?? todayTurns.length}
        />
        <MetricCard icon={CheckCircle2} label="Atendidos" tone="accent" value={report?.atendidos ?? '—'} />
        <MetricCard icon={FileClock} label="Comprobantes por validar" tone="warning" value={toReview.length} />
        <MetricCard
          icon={Wallet}
          label="Cobrado hoy"
          tone="accent"
          value={report ? formatMoney(report.total_dia) : '—'}
          hint={report ? `Señas validadas: ${formatMoney(report.senas_cobradas)}` : undefined}
        />
      </section>
      {Boolean(operations.error) && <Alert>{errorMessage(operations.error, 'No se pudo actualizar el turno.')}</Alert>}
      <Section
        count={toReview.length}
        subtitle={`Señas de turnos de los próximos ${RECEIPT_HORIZON_DAYS} días que esperan tu revisión.`}
        title="Comprobantes para validar"
        tour="hoy-comprobantes"
      >
        <TurnList
          empty={<EmptyState>No hay comprobantes pendientes de revisión. ¡Todo al día!</EmptyState>}
          operations={operations}
          showDate
          showProfessional={hasTeam}
          turns={toReview}
        />
      </Section>
      <Section
        count={upcoming.length}
        subtitle="Turnos de hoy que todavía no terminaron."
        title="Próximos turnos"
        tour="hoy-proximos"
      >
        {todayQuery.error ? (
          <Alert>{errorMessage(todayQuery.error, 'No se pudo cargar la agenda de hoy.')}</Alert>
        ) : (
          <TurnList
            empty={<EmptyState>No quedan turnos por atender hoy.</EmptyState>}
            operations={operations}
            showProfessional={hasTeam}
            turns={upcoming}
          />
        )}
      </Section>
      <ReceiptDrawer operations={operations} />
    </>
  )
}

interface SectionProps {
  title: string
  subtitle: string
  count: number
  /** Identificador para el recorrido guiado. */
  tour: string
  children: React.ReactNode
}

function Section({ title, subtitle, count, tour, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-3" data-tour={tour}>
      <div>
        <h2 className="m-0 flex items-center gap-2 text-lg font-bold">
          {title}
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">{count}</span>
        </h2>
        <p className="m-0 text-sm text-ink-soft">{subtitle}</p>
      </div>
      {children}
    </section>
  )
}
