import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { usersService } from '../../users/services'
import type { UserAccountStatus } from '../../users/types/users.types'

/** The médico picker's own page size - generous enough to cover any realistic clinic's médico
 * roster in one call, matching `UsersController`'s own documented maximum page size. */
const MAX_MEDIC_PAGE_SIZE = 100
const FIRST_PAGE = 1
const MEDIC_ROLE_FILTER = 'Medic' as const

interface UseMedicOptionsResult {
  medics: UserAccountStatus[]
  isLoading: boolean
  loadError: AppError | null
}

/**
 * Lists every médico account, for the `admin`-only médico picker in `MedicConfigurationPage` -
 * reuses `UsersService` (the already-built `users` feature) rather than re-implementing
 * `GET /api/v1/users?role=medic`, since `admin` already sees every account unrestricted (see
 * `features/users/userRoleHierarchy.ts`'s `getListRoleFilterOptions`).
 */
export function useMedicOptions(): UseMedicOptionsResult {
  const { accessToken } = useAuth()
  const [medics, setMedics] = useState<UserAccountStatus[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchMedics() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setLoadError(null)
      try {
        const result = await usersService.listUsers({ role: MEDIC_ROLE_FILTER }, FIRST_PAGE, MAX_MEDIC_PAGE_SIZE, accessToken)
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
  }, [accessToken])

  return { medics, isLoading, loadError }
}
