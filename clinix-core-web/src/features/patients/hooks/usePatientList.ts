import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { patientsService } from '../services'
import type { Patient } from '../types/patients.types'

const FIRST_PAGE = 1
const PAGE_SIZE = 20

interface UsePatientListResult {
  patients: Patient[]
  page: number
  totalPages: number
  totalCount: number
  isLoading: boolean
  listError: AppError | null
  setPage: (page: number) => void
  /** Re-runs the current query - called after registering a patient so the list stays in sync. */
  refetch: () => void
}

/**
 * Wraps the patients feature's paginated listing call behind one hook, same shape as
 * `features/specialties/hooks/useSpecialtyList.ts` - `PatientsPage` reads `patients`/pagination
 * state and calls `setPage`, never touching `PatientsService` directly.
 */
export function usePatientList(): UsePatientListResult {
  const { accessToken } = useAuth()
  const [patients, setPatients] = useState<Patient[]>([])
  const [page, setPage] = useState(FIRST_PAGE)
  const [totalPages, setTotalPages] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [listError, setListError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)

  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchPatients() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setListError(null)
      try {
        const result = await patientsService.listPatients(page, PAGE_SIZE, accessToken)
        if (!isLatestRequest) {
          return
        }
        setPatients(result.items)
        setTotalPages(result.totalPages)
        setTotalCount(result.totalCount)
      } catch (error) {
        if (!isLatestRequest) {
          return
        }
        setListError(toAppError(error))
      } finally {
        if (isLatestRequest) {
          setIsLoading(false)
        }
      }
    }

    void fetchPatients()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, page, refetchCount])

  return { patients, page, totalPages, totalCount, isLoading, listError, setPage, refetch }
}
