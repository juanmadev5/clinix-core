import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { corridorsService } from '../services'
import type { MedicCorridorAssignment } from '../types/corridors.types'

interface UseAssignMedicResult {
  assignMedic: (medicId: string) => Promise<MedicCorridorAssignment | null>
  isAssigning: boolean
  assignError: AppError | null
}

/** Wraps assigning a médico to one corridor (moving them if they were assigned elsewhere). */
export function useAssignMedic(corridorId: string): UseAssignMedicResult {
  const { accessToken } = useAuth()
  const [isAssigning, setIsAssigning] = useState(false)
  const [assignError, setAssignError] = useState<AppError | null>(null)

  const assignMedic = useCallback(
    async (medicId: string): Promise<MedicCorridorAssignment | null> => {
      if (!accessToken) {
        return null
      }
      setIsAssigning(true)
      setAssignError(null)
      try {
        return await corridorsService.assignMedic(corridorId, medicId, accessToken)
      } catch (error) {
        setAssignError(toAppError(error))
        return null
      } finally {
        setIsAssigning(false)
      }
    },
    [accessToken, corridorId],
  )

  return { assignMedic, isAssigning, assignError }
}
