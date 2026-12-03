import { useCallback, useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { medicConfigurationService } from '../services'
import type { ConsultingRoomNumber } from '../types/medicConfiguration.types'

interface UseMedicConsultingRoomNumberResult {
  consultingRoomNumber: ConsultingRoomNumber
  isLoading: boolean
  loadError: AppError | null
  /** Resolves `true` once saved (`null` clears the assignment), `false` if the server rejected it -
   * the reason is then in `saveError`. */
  saveConsultingRoomNumber: (consultingRoomNumber: ConsultingRoomNumber) => Promise<boolean>
  isSaving: boolean
  saveError: AppError | null
}

/**
 * Wraps the médico consulting-room-number resource (`GET`/`PUT /api/v1/medics/{medic_id}/
 * consulting-room-number`) behind one hook - same shape as `useMedicSchedule.ts` for the sibling
 * schedule resource. The editor is keyed by médico, so one instance only ever serves one médico.
 */
export function useMedicConsultingRoomNumber(medicId: string): UseMedicConsultingRoomNumberResult {
  const { accessToken } = useAuth()
  const [consultingRoomNumber, setConsultingRoomNumber] = useState<ConsultingRoomNumber>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<AppError | null>(null)

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchConsultingRoomNumber() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setLoadError(null)
      try {
        const result = await medicConfigurationService.getConsultingRoomNumber(medicId, accessToken)
        if (isLatestRequest) {
          setConsultingRoomNumber(result)
        }
      } catch (error) {
        if (isLatestRequest) {
          setLoadError(toAppError(error))
        }
      } finally {
        if (isLatestRequest) {
          setIsLoading(false)
        }
      }
    }

    void fetchConsultingRoomNumber()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, medicId])

  const saveConsultingRoomNumber = useCallback(
    async (nextConsultingRoomNumber: ConsultingRoomNumber): Promise<boolean> => {
      if (!accessToken) {
        return false
      }
      setIsSaving(true)
      setSaveError(null)
      try {
        const savedNumber = await medicConfigurationService.assignConsultingRoomNumber(
          medicId,
          nextConsultingRoomNumber,
          accessToken,
        )
        setConsultingRoomNumber(savedNumber)
        return true
      } catch (error) {
        setSaveError(toAppError(error))
        return false
      } finally {
        setIsSaving(false)
      }
    },
    [accessToken, medicId],
  )

  return { consultingRoomNumber, isLoading, loadError, saveConsultingRoomNumber, isSaving, saveError }
}
