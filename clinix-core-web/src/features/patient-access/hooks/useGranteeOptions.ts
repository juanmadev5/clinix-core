import { useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { usersService } from '../../users/services'
import type { UserAccountStatus } from '../../users/types/users.types'
import { PATIENT_ACCESS_GRANTEE_ROLES } from '../patientAccessGrantRules'

/** Generous enough for any realistic clinic roster in one call per role - `UsersController`'s own
 * documented maximum page size. */
const MAX_ACCOUNT_PAGE_SIZE = 100
const FIRST_PAGE = 1

interface UseGranteeOptionsResult {
  grantees: UserAccountStatus[]
  isLoading: boolean
  loadError: AppError | null
}

function compareByName(first: UserAccountStatus, second: UserAccountStatus): number {
  return `${first.lastName} ${first.firstName}`.localeCompare(`${second.lastName} ${second.firstName}`)
}

/**
 * The accounts a grant may name - every active `medic` and `special` account, sorted by name -
 * reusing `UsersService` (the `users` feature), which `admin` may call unrestricted. The listing
 * filters by a single role, so it's one call per eligible role. Deactivated accounts are left out:
 * they can't sign in, so granting them access would be meaningless.
 */
export function useGranteeOptions(): UseGranteeOptionsResult {
  const { accessToken } = useAuth()
  const [grantees, setGrantees] = useState<UserAccountStatus[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchGrantees() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setLoadError(null)
      try {
        const pages = await Promise.all(
          PATIENT_ACCESS_GRANTEE_ROLES.map((role) =>
            usersService.listUsers({ role, isActive: true }, FIRST_PAGE, MAX_ACCOUNT_PAGE_SIZE, accessToken),
          ),
        )
        if (isLatestRequest) {
          setGrantees(pages.flatMap((page) => page.items).sort(compareByName))
        }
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

    void fetchGrantees()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken])

  return { grantees, isLoading, loadError }
}
