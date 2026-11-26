import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { isAppError } from '../../../shared/errors/AppError'
import { UNKNOWN_ERROR_CODE } from '../../../shared/errors/errorCodes'
import { authService } from '../services'
import type { AuthenticatedUser, LoginCredentials } from '../types/auth.types'
import { useAuthStore } from './authStore'

interface UseAuthResult {
  user: AuthenticatedUser | null
  isAuthenticated: boolean
  isLoggingIn: boolean
  loginError: AppError | null
  login: (credentials: LoginCredentials) => Promise<boolean>
  logout: () => void
}

function toAppError(error: unknown): AppError {
  if (isAppError(error)) {
    return error
  }
  return { code: UNKNOWN_ERROR_CODE, message: 'Something went wrong.', status: 0 }
}

/**
 * Wraps the auth feature's service + store behind one hook: components call `login`/`logout`
 * and read `user`/`isAuthenticated`, never touching `AuthService` or the Zustand store
 * directly.
 */
export function useAuth(): UseAuthResult {
  const user = useAuthStore((state) => state.user)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [loginError, setLoginError] = useState<AppError | null>(null)

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<boolean> => {
      setIsLoggingIn(true)
      setLoginError(null)
      try {
        const session = await authService.login(credentials)
        setSession(session)
        return true
      } catch (error) {
        setLoginError(toAppError(error))
        return false
      } finally {
        setIsLoggingIn(false)
      }
    },
    [setSession],
  )

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  return { user, isAuthenticated: user !== null, isLoggingIn, loginError, login, logout }
}
