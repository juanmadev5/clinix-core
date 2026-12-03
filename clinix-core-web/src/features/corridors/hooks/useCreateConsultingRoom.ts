import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { corridorsService } from '../services'
import type { ConsultingRoom } from '../types/corridors.types'

interface UseCreateConsultingRoomResult {
  createConsultingRoom: (number: number) => Promise<ConsultingRoom | null>
  isCreating: boolean
  createError: AppError | null
}

/** Wraps registering a consulting room within one corridor. */
export function useCreateConsultingRoom(corridorId: string): UseCreateConsultingRoomResult {
  const { accessToken } = useAuth()
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<AppError | null>(null)

  const createConsultingRoom = useCallback(
    async (number: number): Promise<ConsultingRoom | null> => {
      if (!accessToken) {
        return null
      }
      setIsCreating(true)
      setCreateError(null)
      try {
        return await corridorsService.createConsultingRoom(corridorId, number, accessToken)
      } catch (error) {
        setCreateError(toAppError(error))
        return null
      } finally {
        setIsCreating(false)
      }
    },
    [accessToken, corridorId],
  )

  return { createConsultingRoom, isCreating, createError }
}
