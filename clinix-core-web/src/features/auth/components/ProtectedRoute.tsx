import { Suspense } from 'react'
import type { ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { EmptyState, PageContainer, Panel, Spinner } from '../../../shared/ui'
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
 * than each screen re-checking auth on its own. Redirects an unauthenticated visitor to /login, and
 * confines a session with a pending forced password change to the change-password screen.
 * The server remains the real enforcement point regardless; this only keeps a role-gated screen
 * from being reachable client-side either.
 */
export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { t } = useTranslation()
  const { isAuthenticated, user, mustChangePassword } = useAuth()

  if (!isAuthenticated || user === null) {
    return <Navigate to={ROUTE_PATHS.login} replace />
  }

  if (mustChangePassword) {
    return <Navigate to={ROUTE_PATHS.changePassword} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <PageContainer width="narrow">
        <Panel>
          <div role="alert">
            <EmptyState icon={ShieldAlert} title={t('errors.notAuthorized')} />
          </div>
        </Panel>
      </PageContainer>
    )
  }

  return <Suspense fallback={<Spinner label={t('app.loadingPage')} />}>{children}</Suspense>
}
