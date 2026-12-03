import { useCallback, useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { auditEventsService } from '../services'
import type { AuditEvent, AuditEventListFilter } from '../types/auditEvents.types'

const FIRST_PAGE = 1
const PAGE_SIZE = 25

interface UseAuditEventListResult {
  events: AuditEvent[]
  page: number
  totalPages: number
  totalCount: number
  isLoading: boolean
  listError: AppError | null
  setPage: (page: number) => void
}

/**
 * The audit trail, paginated and filtered - same shape as the other paginated list hooks. The
 * chosen page only holds for the filter it was chosen under: changing any filter starts back at
 * the first page.
 */
export function useAuditEventList(filter: AuditEventListFilter): UseAuditEventListResult {
  const { accessToken } = useAuth()
  const { actionPrefix, actorId, from, to } = filter
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [listError, setListError] = useState<AppError | null>(null)
  const filterKey = [actionPrefix, actorId, from, to].join('|')
  const [pageSelection, setPageSelection] = useState({ page: FIRST_PAGE, filterKey })
  const page = pageSelection.filterKey === filterKey ? pageSelection.page : FIRST_PAGE

  const setPage = useCallback((nextPage: number) => setPageSelection({ page: nextPage, filterKey }), [filterKey])

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchEvents() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setListError(null)
      try {
        const result = await auditEventsService.listAuditEvents(
          { actionPrefix, actorId, from, to },
          page,
          PAGE_SIZE,
          accessToken,
        )
        if (!isLatestRequest) {
          return
        }
        setEvents(result.items)
        setTotalPages(result.totalPages)
        setTotalCount(result.totalCount)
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

    void fetchEvents()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, page, actionPrefix, actorId, from, to])

  return { events, page, totalPages, totalCount, isLoading, listError, setPage }
}
