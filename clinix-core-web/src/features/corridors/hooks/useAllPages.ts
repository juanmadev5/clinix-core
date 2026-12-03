import { useCallback, useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import type { FetchPage } from './usePagedList'

const FIRST_PAGE = 1

export interface UseAllPagesResult<TItem> {
  items: TItem[]
  isLoading: boolean
  loadError: AppError | null
  refetch: () => void
}

/**
 * Loads every page of a paginated endpoint into one list - for the small, institution-sized
 * catalogs this feature needs in full rather than page by page (every corridor, to resolve a name
 * from an id; every eligible médico, to pick from and to look up room numbers). Pages are fetched
 * one after another until the reported `totalPages` is reached. Does nothing while `isEnabled` is
 * false.
 */
export function useAllPages<TItem>(fetchPage: FetchPage<TItem>, isEnabled = true): UseAllPagesResult<TItem> {
  const { accessToken } = useAuth()
  const [items, setItems] = useState<TItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)

  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])

  useEffect(() => {
    if (!accessToken || !isEnabled) {
      return
    }
    let isLatestRequest = true

    async function fetchEveryPage(token: string) {
      setIsLoading(true)
      setLoadError(null)
      try {
        const collectedItems: TItem[] = []
        let page = FIRST_PAGE
        let totalPages = FIRST_PAGE
        do {
          const result = await fetchPage(page, token)
          if (!isLatestRequest) {
            return
          }
          collectedItems.push(...result.items)
          totalPages = result.totalPages
          page += 1
        } while (page <= totalPages)
        setItems(collectedItems)
      } catch (error) {
        if (isLatestRequest) {
          setLoadError(toAppError(error))
        }
      } finally {
        if (isLatestRequest) {
          setIsLoading(false)
        }
      }
    }

    void fetchEveryPage(accessToken)

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, fetchPage, isEnabled, refetchCount])

  return { items, isLoading, loadError, refetch }
}
