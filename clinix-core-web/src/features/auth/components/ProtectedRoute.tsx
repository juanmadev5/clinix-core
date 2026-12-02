import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { useAuth } from '../hooks/useAuth'
import type { Role } from '../types/auth.types'

interface ProtectedRouteProps {
  children: ReactNode
  /** When given, only these roles may see `children` - e.g. the `users` feature's own
   * `USER_ACCOUNT_MANAGEMENT_ROLES`. */
  allowedRoles?: readonly Role[]
}

/**
 * Centralized auth route guard - every protected route wraps itself in this one component rather
 * than each screen re-checking auth on its own. Redirects an unauthenticated visitor to /login.
 * The server remains the real enforcement point regardless; this only keeps a role-gated screen
 * from being reachable client-side either.
 */
export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { t } = useTranslation()
  const { isAuthenticated, user } = useAuth()

  if (!isAuthenticated || user === null) {
    return <Navigate to={ROUTE_PATHS.login} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <p role="alert">{t('errors.notAuthorized')}</p>
  }

  return <>{children}</>
}
