import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { useAuth } from '../hooks/useAuth'

interface RedirectIfAuthenticatedRouteProps {
  children: ReactNode
}

/**
 * Centralized route guard, the mirror image of ProtectedRoute - keeps an already-authenticated
 * visitor from landing back on /login (e.g. via browser back navigation or a stale bookmark) by
 * redirecting to the home route instead of rendering children.
 */
export function RedirectIfAuthenticatedRoute({ children }: RedirectIfAuthenticatedRouteProps) {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to={ROUTE_PATHS.home} replace />
  }

  return <>{children}</>
}
