import { useCallback, useEffect, useState } from 'react'
import { SEARCH_DEBOUNCE_MS, useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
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
  /** What's typed in the search box right now - the query itself only follows it after a short
   * pause in typing. */
  searchText: string
  /** The search actually applied to the list currently shown (debounced `searchText`). */
  appliedSearch: string
  setSearchText: (searchText: string) => void
  setPage: (page: number) => void
  /** Re-runs the current query - called after registering a patient so the list stays in sync. */
  refetch: () => void
}

/**
 * Wraps the patients feature's paginated listing call behind one hook, same shape as
 * `features/specialties/hooks/useSpecialtyList.ts` - `PatientsPage` reads `patients`/pagination
 * state and calls `setPage`/`setSearchText`, never touching `PatientsService` directly. The
 * request waits for a pause in typing, and a new search always starts from the first page (the
 * previous page number may not exist in the narrower result).
 */
export function usePatientList(): UsePatientListResult {
  const { accessToken } = useAuth()
  const [patients, setPatients] = useState<Patient[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [listError, setListError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)
  const [searchText, setSearchText] = useState('')
  const appliedSearch = useDebouncedValue(searchText, SEARCH_DEBOUNCE_MS)
  // The chosen page only holds for the search it was chosen under - a new search starts back at
  // the first page, derived here rather than reset from an effect.
  const [pageSelection, setPageSelection] = useState({ page: FIRST_PAGE, search: '' })
  const page = pageSelection.search === appliedSearch ? pageSelection.page : FIRST_PAGE

  const setPage = useCallback(
    (nextPage: number) => setPageSelection({ page: nextPage, search: appliedSearch }),
    [appliedSearch],
  )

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
        const result = await patientsService.listPatients({ search: appliedSearch }, page, PAGE_SIZE, accessToken)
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
  }, [accessToken, page, refetchCount, appliedSearch])

  return {
    patients,
    page,
    totalPages,
    totalCount,
    isLoading,
    listError,
    searchText,
    appliedSearch,
    setSearchText,
    setPage,
    refetch,
  }
}
