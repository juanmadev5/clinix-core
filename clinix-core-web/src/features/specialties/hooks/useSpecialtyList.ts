import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { specialtiesService } from '../services'
import type { Specialty } from '../types/specialties.types'

const FIRST_PAGE = 1
const PAGE_SIZE = 20

interface UseSpecialtyListResult {
  specialties: Specialty[]
  page: number
  totalPages: number
  totalCount: number
  isLoading: boolean
  listError: AppError | null
  setPage: (page: number) => void
  /** Re-runs the current query - called after creating a specialty so the list stays in sync. */
  refetch: () => void
}

/**
 * Wraps the specialties feature's paginated listing call behind one hook, same shape as
 * `features/users/hooks/useUserList.ts` - `SpecialtiesPage` reads `specialties`/pagination state
 * and calls `setPage`, never touching `SpecialtiesService` directly.
 */
export function useSpecialtyList(): UseSpecialtyListResult {
  const { accessToken } = useAuth()
  const [specialties, setSpecialties] = useState<Specialty[]>([])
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

    async function fetchSpecialties() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setListError(null)
      try {
        const result = await specialtiesService.listSpecialties(page, PAGE_SIZE, accessToken)
        if (!isLatestRequest) {
          return
        }
        setSpecialties(result.items)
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

    void fetchSpecialties()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, page, refetchCount])

  return { specialties, page, totalPages, totalCount, isLoading, listError, setPage, refetch }
}
