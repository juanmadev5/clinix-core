import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { useAuth } from '../hooks/useAuth'

interface RequirePasswordChangeRouteProps {
  children: ReactNode
}

/**
 * Guards the forced change-password screen - the counterpart of `ProtectedRoute`'s redirect into
 * it: only a signed-in session with a pending forced change may see it. A signed-out visitor goes
 * to sign in; a session with nothing pending goes home (a voluntary change uses the user menu's
 * dialog instead).
 */
export function RequirePasswordChangeRoute({ children }: RequirePasswordChangeRouteProps) {
  const { isAuthenticated, mustChangePassword } = useAuth()

  if (!isAuthenticated) {
    return <Navigate to={ROUTE_PATHS.login} replace />
  }

  if (!mustChangePassword) {
    return <Navigate to={ROUTE_PATHS.home} replace />
  }

  return <>{children}</>
}
