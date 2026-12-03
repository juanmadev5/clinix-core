import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { specialtiesService } from '../services'
import type { CreateSpecialtyInput, Specialty } from '../types/specialties.types'

interface UseCreateSpecialtyResult {
  createSpecialty: (input: CreateSpecialtyInput) => Promise<Specialty | null>
  isCreating: boolean
  createError: AppError | null
}

/**
 * Wraps the specialties feature's create call behind one hook: `CreateSpecialtyForm` calls
 * `createSpecialty` and reads `isCreating`/`createError`, never touching `SpecialtiesService`
 * directly.
 */
export function useCreateSpecialty(): UseCreateSpecialtyResult {
  const { accessToken } = useAuth()
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<AppError | null>(null)

  const createSpecialty = useCallback(
    async (input: CreateSpecialtyInput): Promise<Specialty | null> => {
      if (!accessToken) {
        return null
      }
      setIsCreating(true)
      setCreateError(null)
      try {
        return await specialtiesService.createSpecialty(input, accessToken)
      } catch (error) {
        setCreateError(toAppError(error))
        return null
      } finally {
        setIsCreating(false)
      }
    },
    [accessToken],
  )

  return { createSpecialty, isCreating, createError }
}
