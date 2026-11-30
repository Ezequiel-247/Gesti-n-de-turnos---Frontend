import { useState } from 'react'
import type { AvailabilityDay, PublicProfessional, PublicService } from '../../../shared/types/contracts'
import { useAvailabilityDays } from '../api/queries'
import {
  DAYS_PER_WEEK,
  EMPTY_CUSTOMER,
  firstOpenDay,
  weekStartOf,
  type BookingSelection,
  type CustomerFields,
} from '../model/booking'
import { isBookable, needsProfessionalChoice, professionalsFor, resolveProfessional } from '../model/professionals'

/** Un paso visible a la vez (divulgación progresiva). */
export type BookingStep = 'service' | 'professional' | 'schedule' | 'details' | 'review'

/**
 * Estado de la reserva. El cliente elige el servicio y, si más de un
 * profesional lo hace, con quién. El calendario se pide para ese servicio y
 * profesional; la fecha propone el primer día con lugar y la semana visible
 * sigue al día elegido.
 */
export function useBookingFlow(services: PublicService[], professionals: PublicProfessional[]) {
  const [serviceId, setServiceId] = useState<number>()
  const [professionalId, setProfessionalId] = useState<number>()
  const [chosenDate, setChosenDate] = useState<string>()
  const [chosenWeekStart, setChosenWeekStart] = useState<number>()
  const [time, setTime] = useState('')
  const [wantsOptionalDeposit, setWantsOptionalDeposit] = useState(false)
  const [chosenAmount, setChosenAmount] = useState<string>()
  const [step, setStep] = useState<BookingStep>('service')
  const [customer, setCustomer] = useState<CustomerFields>(EMPTY_CUSTOMER)

  const service = services.find((item) => item.id === serviceId)
  const candidates = professionalsFor(service, professionals)
  const professional = resolveProfessional(candidates, professionalId)
  const daysQuery = useAvailabilityDays(serviceId, professional?.id, professional !== undefined)
  const days = daysQuery.data?.dias ?? []
  const date = chosenDate ?? firstOpenDay(days)?.fecha
  const dateIndex = days.findIndex((day) => day.fecha === date)
  const weekStart = chosenWeekStart ?? weekStartOf(dateIndex)
  const lastWeekStart = weekStartOf(days.length - 1)

  const selection: BookingSelection = {
    service,
    professional,
    date,
    time,
    wantsOptionalDeposit,
    depositAmount: chosenAmount ?? service?.monto_sena ?? '',
  }

  /** Borra día y horario: dependen del servicio y del profesional. */
  function clearDateTime() {
    setChosenDate(undefined)
    setChosenWeekStart(undefined)
    setTime('')
  }

  /** Otro servicio puede tener otros profesionales, otra agenda y otra seña. */
  function chooseService(id: number) {
    setServiceId(id)
    setProfessionalId(undefined)
    clearDateTime()
    setWantsOptionalDeposit(false)
    setChosenAmount(undefined)
  }

  /** Cada profesional tiene su agenda: se vuelve a elegir día y horario. */
  function chooseProfessional(id: number) {
    setProfessionalId(id)
    clearDateTime()
  }

  function chooseDate(day: AvailabilityDay) {
    setChosenDate(day.fecha)
    setChosenWeekStart(undefined)
    setTime('')
  }

  function moveWeek(direction: -1 | 1) {
    const next = weekStart + direction * DAYS_PER_WEEK
    setChosenWeekStart(Math.min(Math.max(next, 0), lastWeekStart))
  }

  /**
   * Empieza otra reserva. Conserva teléfono y correo (suele reservar la misma
   * persona, por ejemplo para un acompañante) y borra el nombre.
   */
  function restart() {
    setServiceId(undefined)
    setProfessionalId(undefined)
    clearDateTime()
    setWantsOptionalDeposit(false)
    setChosenAmount(undefined)
    setCustomer((current) => ({ ...current, name: '', surname: '' }))
    setStep('service')
  }

  function toggleOptionalDeposit(wants: boolean) {
    setWantsOptionalDeposit(wants)
    setChosenAmount(undefined)
  }

  return {
    selection,
    step,
    candidates,
    /** El paso "¿Con quién?" solo aparece si hay entre quiénes elegir. */
    asksProfessional: needsProfessionalChoice(candidates),
    /** El negocio tiene más de un profesional: el indicador muestra ese paso. */
    hasTeam: professionals.length > 1,
    isBookable: (item: PublicService) => isBookable(item, professionals),
    customer,
    updateCustomer: (field: keyof CustomerFields, value: string) =>
      setCustomer((current) => ({ ...current, [field]: value })),
    days,
    daysQuery,
    weekStart,
    visibleDays: days.slice(weekStart, weekStart + DAYS_PER_WEEK),
    canGoBack: weekStart > 0,
    canGoForward: weekStart + DAYS_PER_WEEK < days.length,
    chooseService,
    chooseProfessional,
    restart,
    chooseDate,
    chooseTime: setTime,
    moveWeek,
    toggleOptionalDeposit,
    setDepositAmount: setChosenAmount,
    goTo: (next: BookingStep) => setStep(next),
  }
}

export type BookingFlow = ReturnType<typeof useBookingFlow>
