import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { appointmentsService } from '../services'
import type { Appointment, AppointmentListFilter } from '../types/appointments.types'

const FIRST_PAGE = 1
const PAGE_SIZE = 20

interface UseAppointmentListResult {
  canManageAppointments: boolean
  appointments: Appointment[]
  page: number
  totalPages: number
  totalCount: number
  isLoading: boolean
  listError: AppError | null
  setPage: (page: number) => void
  /** Re-runs the current query - called after booking/cancelling/rescheduling an appointment so
   * the list stays in sync. */
  refetch: () => void
}

/**
 * Wraps the appointments feature's paginated listing call behind one hook, same shape as
 * `features/patients/hooks/usePatientList.ts` - `AppointmentsPage` reads `appointments`/pagination
 * state and calls `setPage`, never touching `AppointmentsService` directly. Unlike
 * `usePatientList`, this one's query also depends on the filter's own fields, so they're added to
 * the fetch effect's dependency array the same way `page`/`refetchCount` already are.
 */
export function useAppointmentList(filter: AppointmentListFilter): UseAppointmentListResult {
  const { accessToken } = useAuth()
  const { medicId, status, from, to } = filter
  const [canManageAppointments, setCanManageAppointments] = useState(false)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  // The chosen page only holds for the filter it was chosen under - changing any filter starts
  // back at the first page (the old page number may not exist in the new result), derived here
  // rather than reset from an effect.
  const filterKey = [medicId, status, from, to].join('|')
  const [pageSelection, setPageSelection] = useState({ page: FIRST_PAGE, filterKey })
  const page = pageSelection.filterKey === filterKey ? pageSelection.page : FIRST_PAGE
  const setPage = useCallback((nextPage: number) => setPageSelection({ page: nextPage, filterKey }), [filterKey])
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

    async function fetchAppointments() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setListError(null)
      try {
        const result = await appointmentsService.listAppointments(
          { medicId, status, from, to },
          page,
          PAGE_SIZE,
          accessToken,
        )
        if (!isLatestRequest) {
          return
        }
        setCanManageAppointments(result.canManageAppointments)
        setAppointments(result.items)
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

    void fetchAppointments()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, page, refetchCount, medicId, status, from, to])

  return {
    canManageAppointments: canManageAppointments && listError === null,
    appointments,
    page,
    totalPages,
    totalCount,
    isLoading,
    listError,
    setPage,
    refetch,
  }
}
