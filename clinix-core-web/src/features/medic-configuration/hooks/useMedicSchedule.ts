import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { medicConfigurationService } from '../services'
import type { MedicScheduleBlockRecord, ScheduleBlock } from '../types/medicConfiguration.types'

interface UseMedicScheduleResult {
  blocks: MedicScheduleBlockRecord[]
  isLoading: boolean
  loadError: AppError | null
  saveSchedule: (blocks: ScheduleBlock[]) => Promise<MedicScheduleBlockRecord[] | null>
  isSaving: boolean
  saveError: AppError | null
}

/**
 * Wraps the médico schedule resource (`GET`/`PUT /api/v1/medics/{medic_id}/schedule`) behind one
 * hook - loads the current schedule for `medicId` and exposes `saveSchedule` to replace it
 * entirely, per the backend's own full-replace contract. `medicId` is `null` while an `admin`
 * hasn't picked a médico yet (see `MedicConfigurationPage`), in which case nothing is fetched.
 */
export function useMedicSchedule(medicId: string | null): UseMedicScheduleResult {
  const { accessToken } = useAuth()
  const [blocks, setBlocks] = useState<MedicScheduleBlockRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<AppError | null>(null)

  useEffect(() => {
    if (!accessToken || !medicId) {
      return
    }
    let isLatestRequest = true

    async function fetchSchedule() {
      if (!accessToken || !medicId) {
        return
      }
      setIsLoading(true)
      setLoadError(null)
      try {
        const result = await medicConfigurationService.getSchedule(medicId, accessToken)
        if (!isLatestRequest) {
          return
        }
        setBlocks(result)
      } catch (error) {
        if (!isLatestRequest) {
          return
        }
        setLoadError(toAppError(error))
      } finally {
        if (isLatestRequest) {
          setIsLoading(false)
        }
      }
    }

    void fetchSchedule()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, medicId])

  const saveSchedule = useCallback(
    async (newBlocks: ScheduleBlock[]): Promise<MedicScheduleBlockRecord[] | null> => {
      if (!accessToken || !medicId) {
        return null
      }
      setIsSaving(true)
      setSaveError(null)
      try {
        const result = await medicConfigurationService.replaceSchedule(medicId, newBlocks, accessToken)
        setBlocks(result)
        return result
      } catch (error) {
        setSaveError(toAppError(error))
        return null
      } finally {
        setIsSaving(false)
      }
    },
    [accessToken, medicId],
  )

  return { blocks, isLoading, loadError, saveSchedule, isSaving, saveError }
}
