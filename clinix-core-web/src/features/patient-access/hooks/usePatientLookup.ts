import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { patientAccessService } from '../services'
import type { PatientLookupResult } from '../types/patientAccess.types'

interface UsePatientLookupResult {
  /** The patient the last successful lookup found - `null` before any lookup, after a miss, or
   * after `clear`. */
  patient: PatientLookupResult | null
  isLookingUp: boolean
  lookupError: AppError | null
  lookup: (documentId: string) => Promise<void>
  clear: () => void
}

/**
 * The admin's exact patient lookup by document id - the only way into a patient's access grants,
 * since an admin can never browse the patient registry. A new lookup always replaces the previous
 * patient (or clears it on a miss), so grants are never shown under the wrong name.
 */
export function usePatientLookup(): UsePatientLookupResult {
  const { accessToken } = useAuth()
  const [patient, setPatient] = useState<PatientLookupResult | null>(null)
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [lookupError, setLookupError] = useState<AppError | null>(null)

  const lookup = useCallback(
    async (documentId: string): Promise<void> => {
      if (!accessToken) {
        return
      }
      setIsLookingUp(true)
      setLookupError(null)
      setPatient(null)
      try {
        setPatient(await patientAccessService.lookupPatient(documentId, accessToken))
      } catch (error) {
        setLookupError(toAppError(error))
      } finally {
        setIsLookingUp(false)
      }
    },
    [accessToken],
  )

  const clear = useCallback(() => {
    setPatient(null)
    setLookupError(null)
  }, [])

  return { patient, isLookingUp, lookupError, lookup, clear }
}
