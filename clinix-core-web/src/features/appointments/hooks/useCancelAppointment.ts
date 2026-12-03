import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { appointmentsService } from '../services'
import type { Appointment } from '../types/appointments.types'

interface UseCancelAppointmentResult {
  cancelAppointment: (appointmentId: string) => Promise<Appointment | null>
  isCancelling: boolean
  cancelError: AppError | null
}

/**
 * Wraps the appointments feature's cancel call behind one hook: `AppointmentListTable` calls
 * `cancelAppointment` and reads `isCancelling`/`cancelError`, never touching `AppointmentsService`
 * directly - same shape as `features/patients/hooks/useCreatePatient.ts`.
 */
export function useCancelAppointment(): UseCancelAppointmentResult {
  const { accessToken } = useAuth()
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelError, setCancelError] = useState<AppError | null>(null)

  const cancelAppointment = useCallback(
    async (appointmentId: string): Promise<Appointment | null> => {
      if (!accessToken) {
        return null
      }
      setIsCancelling(true)
      setCancelError(null)
      try {
        return await appointmentsService.cancelAppointment(appointmentId, accessToken)
      } catch (error) {
        setCancelError(toAppError(error))
        return null
      } finally {
        setIsCancelling(false)
      }
    },
    [accessToken],
  )

  return { cancelAppointment, isCancelling, cancelError }
}
