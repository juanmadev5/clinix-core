import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { specialtiesService } from '../../specialties/services'
import type { Specialty } from '../../specialties/types/specialties.types'

/** Generous enough to cover any realistic institution's specialty catalog in one call, matching
 * `SpecialtiesController`'s own documented maximum page size. */
const MAX_SPECIALTY_PAGE_SIZE = 100
const FIRST_PAGE = 1

interface UseAvailableSpecialtiesResult {
  specialties: Specialty[]
  isLoading: boolean
  loadError: AppError | null
}

/**
 * Lists every institution-defined specialty, for the specialty-enablement editor's picker -
 * reuses `SpecialtiesService` (the already-built `specialties` feature) rather than
 * re-implementing `GET /api/v1/specialties`, since `admin`/`medic` (the only roles that ever
 * reach this screen) are both allowed to read the specialty list.
 */
export function useAvailableSpecialties(): UseAvailableSpecialtiesResult {
  const { accessToken } = useAuth()
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)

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
      setLoadError(null)
      try {
        const result = await specialtiesService.listSpecialties(FIRST_PAGE, MAX_SPECIALTY_PAGE_SIZE, accessToken)
        if (!isLatestRequest) {
          return
        }
        setSpecialties(result.items)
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

    void fetchSpecialties()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken])

  return { specialties, isLoading, loadError }
}
