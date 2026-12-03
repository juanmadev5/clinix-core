import { useCallback, useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { patientAccessService } from '../services'
import type { PatientAccessGrant } from '../types/patientAccess.types'

const FIRST_PAGE = 1
const PAGE_SIZE = 20

interface UsePatientAccessGrantListResult {
  grants: PatientAccessGrant[]
  page: number
  totalPages: number
  isLoading: boolean
  listError: AppError | null
  setPage: (page: number) => void
  /** Re-runs the current query - called after a grant/revoke so the list stays in sync. */
  refetch: () => void
}

/**
 * One patient's current access grants, paginated - same shape as the other paginated list hooks.
 * The chosen page only holds for the patient it was chosen under: looking up another patient
 * starts back at the first page.
 */
export function usePatientAccessGrantList(patientId: string): UsePatientAccessGrantListResult {
  const { accessToken } = useAuth()
  const [grants, setGrants] = useState<PatientAccessGrant[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [listError, setListError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)
  const [pageSelection, setPageSelection] = useState({ page: FIRST_PAGE, patientId })
  const page = pageSelection.patientId === patientId ? pageSelection.page : FIRST_PAGE

  const setPage = useCallback((nextPage: number) => setPageSelection({ page: nextPage, patientId }), [patientId])
  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchGrants() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setListError(null)
      try {
        const result = await patientAccessService.listGrants(patientId, page, PAGE_SIZE, accessToken)
        if (!isLatestRequest) {
          return
        }
        setGrants(result.items)
        setTotalPages(result.totalPages)
      } catch (error) {
        if (isLatestRequest) {
          setListError(toAppError(error))
        }
      } finally {
        if (isLatestRequest) {
          setIsLoading(false)
        }
      }
    }

    void fetchGrants()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, patientId, page, refetchCount])

  return { grants, page, totalPages, isLoading, listError, setPage, refetch }
}
