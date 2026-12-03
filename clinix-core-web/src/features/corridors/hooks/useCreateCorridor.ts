import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { corridorsService } from '../services'
import type { Corridor, CreateCorridorInput } from '../types/corridors.types'

interface UseCreateCorridorResult {
  createCorridor: (input: CreateCorridorInput) => Promise<Corridor | null>
  isCreating: boolean
  createError: AppError | null
}

/** Wraps corridor creation: `CreateCorridorForm` calls `createCorridor` and reads
 * `isCreating`/`createError`, never touching `CorridorsService` directly. */
export function useCreateCorridor(): UseCreateCorridorResult {
  const { accessToken } = useAuth()
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<AppError | null>(null)

  const createCorridor = useCallback(
    async (input: CreateCorridorInput): Promise<Corridor | null> => {
      if (!accessToken) {
        return null
      }
      setIsCreating(true)
      setCreateError(null)
      try {
        return await corridorsService.createCorridor(input, accessToken)
      } catch (error) {
        setCreateError(toAppError(error))
        return null
      } finally {
        setIsCreating(false)
      }
    },
    [accessToken],
  )

  return { createCorridor, isCreating, createError }
}
