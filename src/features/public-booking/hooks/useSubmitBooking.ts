import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { errorMessage } from '../../../shared/api/errors'
import type { BookingCreationResponse, CreateBookingInput } from '../../../shared/types/contracts'
import { publicBookingKeys, useCreateBooking } from '../api/queries'
import { isTimeUnavailable, isUncertainFailure } from '../model/booking'

const UNCERTAIN_MESSAGE =
  'No pudimos confirmar el resultado del envío. Para evitar una reserva duplicada, no vuelvas a enviarlo sin verificar primero si llegó la confirmación.'

interface SubmitCallbacks {
  onCreated: (response: BookingCreationResponse, input: CreateBookingInput) => void
  /** El horario se ocupó: hay que volver a elegir. */
  onTimeUnavailable: () => void
}

/**
 * Envía la reserva y traduce el resultado. Un envío incierto bloquea nuevos
 * intentos (contrato, sección 1); un horario ocupado vuelve a consultar horarios.
 */
export function useSubmitBooking({ onCreated, onTimeUnavailable }: SubmitCallbacks) {
  const queryClient = useQueryClient()
  const mutation = useCreateBooking()
  const [formError, setFormError] = useState('')
  const [uncertain, setUncertain] = useState(false)

  function handleFailure(error: unknown) {
    const isUncertain = isUncertainFailure(error)
    setUncertain((current) => current || isUncertain)
    setFormError(isUncertain ? UNCERTAIN_MESSAGE : errorMessage(error, 'No pudimos crear la reserva.'))
    if (isTimeUnavailable(error)) {
      void queryClient.invalidateQueries({ queryKey: publicBookingKeys.allTimes })
      onTimeUnavailable()
    }
  }

  function submit(input: CreateBookingInput) {
    setFormError('')
    mutation.mutate(input, { onSuccess: onCreated, onError: handleFailure })
  }

  return {
    submit,
    formError,
    uncertain,
    isSubmitting: mutation.isPending,
    clearError: () => setFormError(''),
  }
}
