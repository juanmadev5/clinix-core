import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import type { PagedResult } from '../../../shared/api/pagedResponse'

export const FIRST_PAGE = 1
const PATIENT_RECORD_PAGE_SIZE = 20

/** Fetches one page of a historia clínica sub-resource - the caller memoizes it (`useCallback`)
 * over its own real inputs (`patientId`, plus any extra filter), so a new identity means "the query
 * changed" and triggers a refetch. */
export type FetchPatientRecordPage<TItem> = (
  page: number,
  pageSize: number,
  accessToken: string,
) => Promise<PagedResult<TItem>>

export interface PatientRecordPagedList<TItem> {
  items: TItem[]
  page: number
  totalPages: number
  isLoading: boolean
  listError: AppError | null
  setPage: (page: number) => void
  /** Re-runs the current query on the current page - e.g. after deactivating a row in place. */
  refetch: () => void
  /** Re-runs the query from the first page - used after creating/uploading a record, since every
   * historia clínica list is newest-first and the new record lands on page 1. */
  refetchFromFirstPage: () => void
}

/**
 * The paginated-listing state every historia clínica sub-resource shares: page/totalPages, a
 * loading flag, the normalized `AppError`, and a guard that drops a stale response once a newer
 * request (page change, refetch, filter change) has superseded it. Each per-resource list hook is a
 * thin wrapper that only supplies its own `fetchPage`.
 */
export function usePatientRecordPagedList<TItem>(
  fetchPage: FetchPatientRecordPage<TItem>,
): PatientRecordPagedList<TItem> {
  const { accessToken } = useAuth()
  const [items, setItems] = useState<TItem[]>([])
  const [page, setPage] = useState(FIRST_PAGE)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [listError, setListError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)

  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])

  const refetchFromFirstPage = useCallback(() => {
    setPage(FIRST_PAGE)
    setRefetchCount((count) => count + 1)
  }, [])

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchCurrentPage(token: string) {
      setIsLoading(true)
      setListError(null)
      try {
        const result = await fetchPage(page, PATIENT_RECORD_PAGE_SIZE, token)
        if (!isLatestRequest) {
          return
        }
        setItems(result.items)
        setTotalPages(result.totalPages)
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

    void fetchCurrentPage(accessToken)

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, fetchPage, page, refetchCount])

  return { items, page, totalPages, isLoading, listError, setPage, refetch, refetchFromFirstPage }
}
