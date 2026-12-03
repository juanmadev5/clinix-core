import { useCallback, useEffect, useState } from 'react'
import type { PagedResult } from '../../../shared/api/pagedResponse'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'

const FIRST_PAGE = 1

/** Fetches one page with the acting user's token - must be referentially stable (`useCallback`),
 * since a new function means a new query. */
export type FetchPage<TItem> = (page: number, accessToken: string) => Promise<PagedResult<TItem>>

export interface UsePagedListResult<TItem> {
  items: TItem[]
  page: number
  totalPages: number
  isLoading: boolean
  listError: AppError | null
  setPage: (page: number) => void
  /** Re-runs the current query - called after a create so the list stays in sync. */
  refetch: () => void
}

/**
 * The paginated-listing state machine every list in this feature shares (corridors, a corridor's
 * consulting rooms, its assigned médicos) - same behavior as `features/patients/hooks/
 * usePatientList.ts`, factored out once here instead of being copied three times. Ignores a
 * response that arrives after a newer query has started.
 */
export function usePagedList<TItem>(fetchPage: FetchPage<TItem>): UsePagedListResult<TItem> {
  const { accessToken } = useAuth()
  const [items, setItems] = useState<TItem[]>([])
  const [page, setPage] = useState(FIRST_PAGE)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [listError, setListError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)

  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchCurrentPage(token: string) {
      setIsLoading(true)
      setListError(null)
      try {
        const result = await fetchPage(page, token)
        if (!isLatestRequest) {
          return
        }
        setItems(result.items)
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

    void fetchCurrentPage(accessToken)

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, fetchPage, page, refetchCount])

  return { items, page, totalPages, isLoading, listError, setPage, refetch }
}
