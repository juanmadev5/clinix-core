import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { patientsService } from '../services'
import type { CreatePatientInput, Patient } from '../types/patients.types'

interface UseCreatePatientResult {
  createPatient: (input: CreatePatientInput) => Promise<Patient | null>
  isCreating: boolean
  createError: AppError | null
}

/**
 * Wraps the patients feature's registration call behind one hook: `CreatePatientForm` calls
 * `createPatient` and reads `isCreating`/`createError`, never touching `PatientsService` directly.
 */
export function useCreatePatient(): UseCreatePatientResult {
  const { accessToken } = useAuth()
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<AppError | null>(null)

  const createPatient = useCallback(
    async (input: CreatePatientInput): Promise<Patient | null> => {
      if (!accessToken) {
        return null
      }
      setIsCreating(true)
      setCreateError(null)
      try {
        return await patientsService.createPatient(input, accessToken)
      } catch (error) {
        setCreateError(toAppError(error))
        return null
      } finally {
        setIsCreating(false)
      }
    },
    [accessToken],
  )

  return { createPatient, isCreating, createError }
}
