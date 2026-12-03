import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { appointmentsService } from '../services'
import type { Appointment, CreateAppointmentInput } from '../types/appointments.types'

interface UseCreateAppointmentResult {
  createAppointment: (input: CreateAppointmentInput) => Promise<Appointment | null>
  isCreating: boolean
  createError: AppError | null
}

/**
 * Wraps the appointments feature's booking call behind one hook: `BookAppointmentForm` calls
 * `createAppointment` and reads `isCreating`/`createError`, never touching `AppointmentsService`
 * directly - same shape as `features/patients/hooks/useCreatePatient.ts`.
 */
export function useCreateAppointment(): UseCreateAppointmentResult {
  const { accessToken } = useAuth()
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<AppError | null>(null)

  const createAppointment = useCallback(
    async (input: CreateAppointmentInput): Promise<Appointment | null> => {
      if (!accessToken) {
        return null
      }
      setIsCreating(true)
      setCreateError(null)
      try {
        return await appointmentsService.createAppointment(input, accessToken)
      } catch (error) {
        setCreateError(toAppError(error))
        return null
      } finally {
        setIsCreating(false)
      }
    },
    [accessToken],
  )

  return { createAppointment, isCreating, createError }
}
