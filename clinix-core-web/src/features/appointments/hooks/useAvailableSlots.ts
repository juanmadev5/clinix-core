import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { appointmentsService } from '../services'
import type { AvailableSlot } from '../types/appointments.types'

/** Generous enough to cover every slot a single day's schedule could realistically produce, in
 * one call, matching `MedicAvailableSlotsController`'s own documented maximum page size. */
const MAX_SLOT_PAGE_SIZE = 100
const FIRST_PAGE = 1

interface UseAvailableSlotsResult {
  slots: AvailableSlot[]
  isLoading: boolean
  loadError: AppError | null
}

/**
 * Lists a médico's calculated available start times for one specialty/date - disabled/empty until
 * all three (`medicId`/`specialtyId`/`date`) are actually chosen, and re-fetched whenever any one
 * of them changes. Shared by the booking form and the reschedule form.
 */
export function useAvailableSlots(
  medicId: string | null,
  specialtyId: string | null,
  date: string | null,
): UseAvailableSlotsResult {
  const { accessToken } = useAuth()
  const [slots, setSlots] = useState<AvailableSlot[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)

  useEffect(() => {
    let isLatestRequest = true

    async function fetchSlots() {
      if (!accessToken || !medicId || !specialtyId || !date) {
        setSlots([])
        return
      }
      setSlots([])
      setIsLoading(true)
      setLoadError(null)
      try {
        const result = await appointmentsService.listAvailableSlots(
          medicId,
          specialtyId,
          date,
          FIRST_PAGE,
          MAX_SLOT_PAGE_SIZE,
          accessToken,
        )
        if (!isLatestRequest) {
          return
        }
        setSlots(result.items)
      } catch (error) {
        if (!isLatestRequest) {
          return
        }
        setLoadError(toAppError(error))
      } finally {
        if (isLatestRequest) {
          setIsLoading(false)
        }
      }
    }

    void fetchSlots()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, medicId, specialtyId, date])

  return { slots, isLoading, loadError }
}
