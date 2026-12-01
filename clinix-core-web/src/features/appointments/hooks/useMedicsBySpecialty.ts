import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { appointmentsService } from '../services'
import type { MedicSummary } from '../types/appointments.types'

/** Generous enough to cover every médico with a given specialty enabled in one call, matching
 * `GET /api/v1/specialties/{specialtyId}/medics`'s own documented maximum page size. */
const MAX_MEDIC_PAGE_SIZE = 100
const FIRST_PAGE = 1

interface UseMedicsBySpecialtyResult {
  medics: MedicSummary[]
  isLoading: boolean
  loadError: AppError | null
}

/**
 * Lists médicos that have `specialtyId` enabled - feeds the booking form's médico picker (and the
 * appointment list filter's médico picker), disabled/empty until a specialty is actually chosen.
 */
export function useMedicsBySpecialty(specialtyId: string | null): UseMedicsBySpecialtyResult {
  const { accessToken } = useAuth()
  const [medics, setMedics] = useState<MedicSummary[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)

  useEffect(() => {
    let isLatestRequest = true

    async function fetchMedics() {
      if (!accessToken || !specialtyId) {
        setMedics([])
        return
      }
      setMedics([])
      setIsLoading(true)
      setLoadError(null)
      try {
        const result = await appointmentsService.listMedicsBySpecialty(
          specialtyId,
          FIRST_PAGE,
          MAX_MEDIC_PAGE_SIZE,
          accessToken,
        )
        if (!isLatestRequest) {
          return
        }
        setMedics(result.items)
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

    void fetchMedics()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, specialtyId])

  return { medics, isLoading, loadError }
}
