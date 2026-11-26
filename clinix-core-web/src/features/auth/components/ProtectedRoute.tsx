import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { useAuth } from '../hooks/useAuth'
import type { Role } from '../types/auth.types'

interface ProtectedRouteProps {
  children: ReactNode
  /** When given, only these roles may see `children` - no route passes this yet (there's only
   * one placeholder authenticated route so far), but the mechanism is in place for when a
   * role-specific screen is added. */
  allowedRoles?: Role[]
}

/**
 * Centralized auth route guard, per coding-standards.md's routing note - redirects an
 * unauthenticated visitor to /login. The server remains the real enforcement point regardless;
 * this only keeps a role-gated screen from being reachable client-side either.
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
