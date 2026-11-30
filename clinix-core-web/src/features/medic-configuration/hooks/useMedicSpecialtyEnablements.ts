import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { medicConfigurationService } from '../services'
import type { MedicSpecialtyEnablementRecord, SpecialtyEnablement } from '../types/medicConfiguration.types'

interface UseMedicSpecialtyEnablementsResult {
  enablements: MedicSpecialtyEnablementRecord[]
  isLoading: boolean
  loadError: AppError | null
  saveEnablements: (enablements: SpecialtyEnablement[]) => Promise<MedicSpecialtyEnablementRecord[] | null>
  isSaving: boolean
  saveError: AppError | null
}

/**
 * Wraps the médico specialty-enablement resource (`GET`/`PUT /api/v1/medics/{medic_id}/specialties`)
 * behind one hook - same shape as `useMedicSchedule.ts` for the sibling schedule resource.
 * `medicId` is `null` while an `admin` hasn't picked a médico yet, in which case nothing is
 * fetched.
 */
export function useMedicSpecialtyEnablements(medicId: string | null): UseMedicSpecialtyEnablementsResult {
  const { accessToken } = useAuth()
  const [enablements, setEnablements] = useState<MedicSpecialtyEnablementRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<AppError | null>(null)

  useEffect(() => {
    if (!accessToken || !medicId) {
      return
    }
    let isLatestRequest = true

    async function fetchEnablements() {
      if (!accessToken || !medicId) {
        return
      }
      setIsLoading(true)
      setLoadError(null)
      try {
        const result = await medicConfigurationService.getSpecialtyEnablements(medicId, accessToken)
        if (!isLatestRequest) {
          return
        }
        setEnablements(result)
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

    void fetchEnablements()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, medicId])

  const saveEnablements = useCallback(
    async (newEnablements: SpecialtyEnablement[]): Promise<MedicSpecialtyEnablementRecord[] | null> => {
      if (!accessToken || !medicId) {
        return null
      }
      setIsSaving(true)
      setSaveError(null)
      try {
        const result = await medicConfigurationService.replaceSpecialtyEnablements(
          medicId,
          newEnablements,
          accessToken,
        )
        setEnablements(result)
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

  return { enablements, isLoading, loadError, saveEnablements, isSaving, saveError }
}
