import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { appointmentsService } from '../services'
import type { Appointment, RescheduleAppointmentInput } from '../types/appointments.types'

interface UseRescheduleAppointmentResult {
  rescheduleAppointment: (appointmentId: string, input: RescheduleAppointmentInput) => Promise<Appointment | null>
  isRescheduling: boolean
  rescheduleError: AppError | null
}

/**
 * Wraps the appointments feature's reschedule call behind one hook: `RescheduleAppointmentForm`
 * calls `rescheduleAppointment` and reads `isRescheduling`/`rescheduleError`, never touching
 * `AppointmentsService` directly - same shape as `features/patients/hooks/useCreatePatient.ts`.
 */
export function useRescheduleAppointment(): UseRescheduleAppointmentResult {
  const { accessToken } = useAuth()
  const [isRescheduling, setIsRescheduling] = useState(false)
  const [rescheduleError, setRescheduleError] = useState<AppError | null>(null)

  const rescheduleAppointment = useCallback(
    async (appointmentId: string, input: RescheduleAppointmentInput): Promise<Appointment | null> => {
      if (!accessToken) {
        return null
      }
      setIsRescheduling(true)
      setRescheduleError(null)
      try {
        return await appointmentsService.rescheduleAppointment(appointmentId, input, accessToken)
      } catch (error) {
        setRescheduleError(toAppError(error))
        return null
      } finally {
        setIsRescheduling(false)
      }
    },
    [accessToken],
  )

  return { rescheduleAppointment, isRescheduling, rescheduleError }
}
