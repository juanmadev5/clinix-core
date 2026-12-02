import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { clinicalRecordsService } from '../services'
import { MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE } from '../services/clinicalRecordErrorCodes'
import type { MedicalBackgroundEntry } from '../types/clinicalRecords.types'

interface UseDeactivateMedicalBackgroundEntryResult {
  deactivateEntry: (entryId: string) => Promise<MedicalBackgroundEntry | null>
  /** The id of the entry currently being deactivated, so only that row shows a busy state -
   * `null` when no deactivation is in flight. */
  deactivatingEntryId: string | null
  deactivateError: AppError | null
}

/**
 * Wraps the medical-background deactivation call behind one hook:
 * `MedicalBackgroundEntryListTable` calls `deactivateEntry` and reads
 * `deactivatingEntryId`/`deactivateError`, never touching `ClinicalRecordsService` directly - same
 * shape as `features/appointments/hooks/useCancelAppointment.ts`.
 *
 * `onEntryChanged` runs whenever the entry's server-side state no longer matches the list on
 * screen: after a successful deactivation, and also after an already-deactivated conflict (someone
 * else deactivated it first), so the stale row gets refreshed either way.
 */
export function useDeactivateMedicalBackgroundEntry(
  patientId: string,
  onEntryChanged: () => void,
): UseDeactivateMedicalBackgroundEntryResult {
  const { accessToken } = useAuth()
  const [deactivatingEntryId, setDeactivatingEntryId] = useState<string | null>(null)
  const [deactivateError, setDeactivateError] = useState<AppError | null>(null)

  const deactivateEntry = useCallback(
    async (entryId: string): Promise<MedicalBackgroundEntry | null> => {
      if (!accessToken) {
        return null
      }
      setDeactivatingEntryId(entryId)
      setDeactivateError(null)
      try {
        const deactivatedEntry = await clinicalRecordsService.deactivateMedicalBackgroundEntry(
          patientId,
          entryId,
          accessToken,
        )
        onEntryChanged()
        return deactivatedEntry
      } catch (error) {
        const appError = toAppError(error)
        setDeactivateError(appError)
        if (appError.code === MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE) {
          onEntryChanged()
        }
        return null
      } finally {
        setDeactivatingEntryId(null)
      }
    },
    [accessToken, patientId, onEntryChanged],
  )

  return { deactivateEntry, deactivatingEntryId, deactivateError }
}
