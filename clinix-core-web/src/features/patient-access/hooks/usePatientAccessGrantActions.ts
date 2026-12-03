import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { patientAccessService } from '../services'
import type { PatientAccessGrant } from '../types/patientAccess.types'

interface UsePatientAccessGrantActionsResult {
  /** Resolves with the grant, or `null` if the server rejected it (reason in `grantError`). */
  grantAccess: (granteeUserId: string) => Promise<PatientAccessGrant | null>
  isGranting: boolean
  grantError: AppError | null
  /** Resolves `true` once revoked, `false` if the server rejected it (reason in `revokeError`). */
  revokeAccess: (granteeUserId: string) => Promise<boolean>
  isRevoking: boolean
  revokeError: AppError | null
}

/** Grant and revoke for one patient's historia clínica access - each with its own in-flight and
 * error state, since the page shows them in different places (the grant dialog vs. the list). */
export function usePatientAccessGrantActions(patientId: string): UsePatientAccessGrantActionsResult {
  const { accessToken } = useAuth()
  const [isGranting, setIsGranting] = useState(false)
  const [grantError, setGrantError] = useState<AppError | null>(null)
  const [isRevoking, setIsRevoking] = useState(false)
  const [revokeError, setRevokeError] = useState<AppError | null>(null)

  const grantAccess = useCallback(
    async (granteeUserId: string): Promise<PatientAccessGrant | null> => {
      if (!accessToken) {
        return null
      }
      setIsGranting(true)
      setGrantError(null)
      try {
        return await patientAccessService.grantAccess(patientId, granteeUserId, accessToken)
      } catch (error) {
        setGrantError(toAppError(error))
        return null
      } finally {
        setIsGranting(false)
      }
    },
    [accessToken, patientId],
  )

  const revokeAccess = useCallback(
    async (granteeUserId: string): Promise<boolean> => {
      if (!accessToken) {
        return false
      }
      setIsRevoking(true)
      setRevokeError(null)
      try {
        await patientAccessService.revokeAccess(patientId, granteeUserId, accessToken)
        return true
      } catch (error) {
        setRevokeError(toAppError(error))
        return false
      } finally {
        setIsRevoking(false)
      }
    },
    [accessToken, patientId],
  )

  return { grantAccess, isGranting, grantError, revokeAccess, isRevoking, revokeError }
}
