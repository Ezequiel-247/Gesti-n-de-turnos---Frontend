import { useState, type ReactNode } from 'react'
import type { BookingCreationResponse, TurnDetails } from '../../../shared/types/contracts'
import { usePublicServices, useServiceTimes } from '../api/queries'
import { BookingFrame } from '../components/BookingFrame'
import { BookingResultView } from '../components/BookingResultView'
import { DetailsStep } from '../components/DetailsStep'
import { ProfessionalStep } from '../components/ProfessionalStep'
import { ReviewStep } from '../components/ReviewStep'
import { ScheduleStep } from '../components/ScheduleStep'
import { ServiceStep } from '../components/ServiceStep'
import { useBookingFlow, type BookingStep } from '../hooks/useBookingFlow'
import { useSubmitBooking } from '../hooks/useSubmitBooking'
import { buildBookingInput } from '../model/booking'

interface BookingResult {
  response: BookingCreationResponse
  customerName: string
}

const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

/** Pasos con barra de acción fija abajo en pantallas chicas. */
const STEPS_WITH_BOTTOM_BAR = new Set<BookingStep>(['service', 'professional', 'schedule'])

/** Reserva pública en tres pasos: servicio, día y horario, datos (CU-01). */
export function PublicBookingPage() {
  const servicesQuery = usePublicServices()
  const services = servicesQuery.data?.servicios ?? []
  const business = servicesQuery.data?.negocio ?? null
  const baseFlow = useBookingFlow(services, servicesQuery.data?.profesionales ?? [])
  const { service, professional, date } = baseFlow.selection
  const timesQuery = useServiceTimes(service?.id, date, professional?.id)
  const [result, setResult] = useState<BookingResult>()

  const submission = useSubmitBooking({
    onCreated: (response, input) => {
      setResult({ response, customerName: input.nombre })
      scrollToTop()
    },
    onTimeUnavailable: () => {
      baseFlow.chooseTime('')
      baseFlow.goTo('schedule')
    },
  })

  /** Cambiar de paso limpia el error del envío y vuelve arriba. */
  const flow = {
    ...baseFlow,
    goTo: (step: BookingStep) => {
      submission.clearError()
      baseFlow.goTo(step)
      scrollToTop()
    },
  }

  function confirm() {
    if (service && date) {
      submission.submit(buildBookingInput({ ...flow.selection, service, date }, flow.customer))
    }
  }

  function updateTurn(turno: TurnDetails) {
    setResult((current) => current && { ...current, response: { ...current.response, turno } })
  }

  const screens: Record<BookingStep, ReactNode> = {
    service: (
      <ServiceStep
        business={business}
        flow={flow}
        isLoading={servicesQuery.isPending}
        loadError={servicesQuery.error}
        onReload={() => void servicesQuery.refetch()}
        services={services}
      />
    ),
    professional: service && <ProfessionalStep flow={flow} service={service} />,
    schedule: service && (
      <ScheduleStep
        daysState={{
          data: flow.days,
          isLoading: flow.daysQuery.isPending,
          error: flow.daysQuery.error,
          retry: () => void flow.daysQuery.refetch(),
        }}
        flow={flow}
        notice={submission.formError}
        onContinue={() => flow.goTo('details')}
        service={service}
        timesState={{
          data: timesQuery.data?.horarios ?? [],
          isLoading: timesQuery.isFetching,
          error: timesQuery.error,
          retry: () => void timesQuery.refetch(),
        }}
      />
    ),
    details: <DetailsStep flow={flow} />,
    review: service && (
      <ReviewStep
        flow={flow}
        formError={submission.formError}
        isSubmitting={submission.isSubmitting}
        onConfirm={confirm}
        service={service}
        uncertain={submission.uncertain}
      />
    ),
  }

  return (
    <BookingFrame withBottomBar={!result && STEPS_WITH_BOTTOM_BAR.has(flow.step)}>
      {result ? (
        <BookingResultView
          business={business}
          customerName={result.customerName}
          onBookAnother={() => {
            setResult(undefined)
            flow.restart()
            scrollToTop()
          }}
          onTurnUpdated={updateTurn}
          response={result.response}
        />
      ) : (
        screens[flow.step]
      )}
    </BookingFrame>
  )
}
