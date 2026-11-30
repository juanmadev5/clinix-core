import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { usersService } from '../services'
import type { Role } from '../../auth/types/auth.types'
import type { UserAccountStatus } from '../types/users.types'

const FIRST_PAGE = 1
const PAGE_SIZE = 20

interface UseUserListResult {
  accounts: UserAccountStatus[]
  page: number
  totalPages: number
  totalCount: number
  isLoading: boolean
  listError: AppError | null
  roleFilter: Role | undefined
  isActiveFilter: boolean | undefined
  setRoleFilter: (role: Role | undefined) => void
  setIsActiveFilter: (isActive: boolean | undefined) => void
  setPage: (page: number) => void
  /** Re-runs the current query - called after a create/deactivate/reactivate action so the list
   * stays in sync with the account the acting user just changed. */
  refetch: () => void
}

/**
 * Wraps the users feature's paginated listing call behind one hook: `UsersPage` reads
 * `accounts`/pagination state and calls `setRoleFilter`/`setIsActiveFilter`/`setPage`, never
 * touching `UsersService` directly. Changing either filter resets back to the first page, since
 * the previous page number may no longer exist under the new filter.
 */
export function useUserList(): UseUserListResult {
  const { accessToken } = useAuth()
  const [accounts, setAccounts] = useState<UserAccountStatus[]>([])
  const [page, setPage] = useState(FIRST_PAGE)
  const [totalPages, setTotalPages] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [roleFilter, setRoleFilterState] = useState<Role | undefined>(undefined)
  const [isActiveFilter, setIsActiveFilterState] = useState<boolean | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(false)
  const [listError, setListError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)

  const setRoleFilter = useCallback((role: Role | undefined) => {
    setRoleFilterState(role)
    setPage(FIRST_PAGE)
  }, [])

  const setIsActiveFilter = useCallback((isActive: boolean | undefined) => {
    setIsActiveFilterState(isActive)
    setPage(FIRST_PAGE)
  }, [])

  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchUsers() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setListError(null)
      try {
        const result = await usersService.listUsers(
          { role: roleFilter, isActive: isActiveFilter },
          page,
          PAGE_SIZE,
          accessToken,
        )
        if (!isLatestRequest) {
          return
        }
        setAccounts(result.items)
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

    void fetchUsers()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, roleFilter, isActiveFilter, page, refetchCount])

  return {
    accounts,
    page,
    totalPages,
    totalCount,
    isLoading,
    listError,
    roleFilter,
    isActiveFilter,
    setRoleFilter,
    setIsActiveFilter,
    setPage,
    refetch,
  }
}
