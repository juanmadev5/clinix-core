import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { appointmentsService } from '../services'
import type { Appointment, AppointmentListFilter } from '../types/appointments.types'

const FIRST_PAGE = 1
const PAGE_SIZE = 20

interface UseAppointmentListResult {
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
  const { medicId, from, to } = filter
  const [appointments, setAppointments] = useState<Appointment[]>([])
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

    async function fetchAppointments() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setListError(null)
      try {
        const result = await appointmentsService.listAppointments({ medicId, from, to }, page, PAGE_SIZE, accessToken)
        if (!isLatestRequest) {
          return
        }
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
  }, [accessToken, page, refetchCount, medicId, from, to])

  return { appointments, page, totalPages, totalCount, isLoading, listError, setPage, refetch }
}
