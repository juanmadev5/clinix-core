import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { logger } from '../../../shared/lib/logger'
import { authService } from '../services'
import type { AuthenticatedUser, LoginCredentials } from '../types/auth.types'
import { useAuthStore } from './authStore'

interface UseAuthResult {
  user: AuthenticatedUser | null
  /** The raw access token, kept available for any other feature's authenticated calls (e.g. the
   * `Authorization` header a `users`-feature request needs) - components still never read the
   * Zustand store directly, only this hook. */
  accessToken: string | null
  isAuthenticated: boolean
  /** The signed-in account still has to replace a reset/temporary password before anything else. */
  mustChangePassword: boolean
  isLoggingIn: boolean
  loginError: AppError | null
  login: (credentials: LoginCredentials) => Promise<boolean>
  logout: () => Promise<void>
}

/**
 * Wraps the auth feature's service + store behind one hook: components call `login`/`logout`
 * and read `user`/`isAuthenticated`, never touching `AuthService` or the Zustand store
 * directly.
 */
export function useAuth(): UseAuthResult {
  const user = useAuthStore((state) => state.user)
  const accessToken = useAuthStore((state) => state.accessToken)
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword)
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

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout()
    } catch (error) {
      logger.warn('Server-side logout failed; clearing local session anyway', error)
    } finally {
      clearSession()
    }
  }, [clearSession])

  return {
    user,
    accessToken,
    isAuthenticated: user !== null,
    mustChangePassword,
    isLoggingIn,
    loginError,
    login,
    logout,
  }
}
