import {
  Ban,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Wallet,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../../shared/api/errors'
import { saveFile } from '../../../shared/browser/download'
import { addDays, businessToday, formatLongDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import type { DailyReport } from '../../../shared/types/contracts'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { Tooltip } from '../../../shared/ui/Tooltip'
import { Card } from '../../../shared/ui/Card'
import { Field } from '../../../shared/ui/Field'
import { MetricCard, type MetricTone } from '../../../shared/ui/MetricCard'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { compactInputClasses, inputClasses } from '../../../shared/ui/styles'
import { useDailyReport, useTurnsExport } from '../api/queries'
import { isValidPeriod } from '../reports/period'

const METRICS: {
  icon: LucideIcon
  tone: MetricTone
  label: string
  hint: string
  value: (report: DailyReport) => string | number
}[] = [
  {
    icon: CalendarCheck,
    tone: 'brand',
    label: 'Turnos del día',
    hint: 'Reservas registradas',
    value: (r) => r.cantidad_turnos,
  },
  {
    icon: CheckCircle2,
    tone: 'accent',
    label: 'Atendidos',
    hint: 'Marcados como atendidos',
    value: (r) => r.atendidos,
  },
  { icon: Ban, tone: 'danger', label: 'Cancelados', hint: 'Liberaron su horario', value: (r) => r.cancelados },
  {
    icon: WalletCards,
    tone: 'warning',
    label: 'Señas cobradas',
    hint: 'Validadas por el negocio',
    value: (r) => formatMoney(r.senas_cobradas),
  },
  {
    icon: Wallet,
    tone: 'accent',
    label: 'Total atendido',
    hint: 'Suma de turnos atendidos',
    value: (r) => formatMoney(r.total_dia),
  },
]

/** Reporte del día y exportación de turnos a Excel (CU-07). */
export function ReportsPage() {
  const [date, setDate] = useState(businessToday)
  const reportQuery = useDailyReport(date)
  const report = reportQuery.isFetching ? undefined : reportQuery.data

  return (
    <>
      <PageHeader
        actions={
          <div className="flex items-center gap-2" data-tour="reporte-dia">
            <Tooltip label="Día anterior">
              <Button
                aria-label="Día anterior"
                onClick={() => setDate(addDays(date, -1))}
                size="sm"
                variant="secondary"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </Button>
            </Tooltip>
            <input
              aria-label="Día analizado"
              className={compactInputClasses}
              onChange={(event) => setDate(event.target.value)}
              type="date"
              value={date}
            />
            <Tooltip label="Día siguiente">
              <Button
                aria-label="Día siguiente"
                onClick={() => setDate(addDays(date, 1))}
                size="sm"
                variant="secondary"
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </Tooltip>
          </div>
        }
        description={<span className="first-letter:uppercase">{formatLongDate(date)}</span>}
        eyebrow="Métricas"
        title="Reporte diario"
      />
      {reportQuery.error && <Alert>{errorMessage(reportQuery.error, 'No se pudo cargar el reporte.')}</Alert>}
      <section
        aria-live="polite"
        aria-label="Indicadores del día"
        data-tour="reporte-indicadores"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5"
      >
        {METRICS.map((metric) => (
          <MetricCard
            hint={metric.hint}
            icon={metric.icon}
            key={metric.label}
            label={metric.label}
            tone={metric.tone}
            value={report ? metric.value(report) : '—'}
          />
        ))}
      </section>
      <ExportCard />
    </>
  )
}

/** Descarga del detalle de turnos de un período en Excel (RN-26). */
function ExportCard() {
  const [from, setFrom] = useState(() => businessToday(-6))
  const [to, setTo] = useState(businessToday)
  const download = useTurnsExport()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    download.mutate({ from, to }, { onSuccess: (file) => saveFile(file, `turnos_${from}_${to}.xlsx`) })
  }

  return (
    <Card className="flex flex-col gap-4" data-tour="exportar">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
          <Download className="size-5" />
        </span>
        <div>
          <h2 className="m-0 text-lg font-bold">Exportar turnos</h2>
          <p className="m-0 text-sm text-ink-soft">
            Detalle del período en Excel: cliente, servicio, profesional, precio, estado y seña, con el total de lo
            atendido.
          </p>
        </div>
      </div>
      <form className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={submit}>
        <Field label="Desde">
          <input
            className={inputClasses}
            onChange={(event) => setFrom(event.target.value)}
            required
            type="date"
            value={from}
          />
        </Field>
        <Field label="Hasta">
          <input
            className={inputClasses}
            onChange={(event) => setTo(event.target.value)}
            required
            type="date"
            value={to}
          />
        </Field>
        <Button className="min-h-12" disabled={download.isPending || !isValidPeriod(from, to)} type="submit">
          <Download aria-hidden="true" className="size-4" />
          {download.isPending ? 'Preparando…' : 'Descargar .xlsx'}
        </Button>
      </form>
      {download.error && <Alert>{errorMessage(download.error, 'No se pudo descargar la exportación.')}</Alert>}
    </Card>
  )
}
