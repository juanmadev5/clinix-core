import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { usersService } from '../services'
import type { CreateUserInput, UserAccount } from '../types/users.types'

interface UseCreateUserResult {
  createUser: (input: CreateUserInput) => Promise<UserAccount | null>
  isCreating: boolean
  createError: AppError | null
}

/**
 * Wraps the users feature's create-account call behind one hook: `CreateUserForm` calls
 * `createUser` and reads `isCreating`/`createError`, never touching `UsersService` directly.
 */
export function useCreateUser(): UseCreateUserResult {
  const { accessToken } = useAuth()
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<AppError | null>(null)

  const createUser = useCallback(
    async (input: CreateUserInput): Promise<UserAccount | null> => {
      if (!accessToken) {
        return null
      }
      setIsCreating(true)
      setCreateError(null)
      try {
        return await usersService.createUser(input, accessToken)
      } catch (error) {
        setCreateError(toAppError(error))
        return null
      } finally {
        setIsCreating(false)
      }
    },
    [accessToken],
  )

  return { createUser, isCreating, createError }
}
