import { useTranslation } from 'react-i18next'
import { RouterProvider } from 'react-router-dom'
import { useSessionLifecycle } from './features/auth/hooks/useSessionLifecycle'
import { ErrorBoundary } from './shared/components/ErrorBoundary'
import { Spinner } from './shared/ui'
import { router } from './app/routes'

function App() {
  const { t } = useTranslation()
  // Mounted exactly once here, not in AppLayout/useAuth - it owns the session's restore/proactive
  // refresh timers and the shared API client's 401 handler, none of which should be re-instantiated
  // per component that happens to call useAuth.
  const { isRestoringSession } = useSessionLifecycle()

  return (
    <ErrorBoundary>
      {isRestoringSession && (
        <div className="flex min-h-screen items-center justify-center bg-background text-text-muted">
          <Spinner label={t('app.restoringSession')} />
        </div>
      )}
      {!isRestoringSession && <RouterProvider router={router} />}
    </ErrorBoundary>
  )
}

export default App
