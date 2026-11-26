import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'

/** Top-level authenticated-area shell: a header with a nav placeholder, and the current
 * route's content below it. Composes the auth feature's hook, so it belongs here (the app's
 * composition root) rather than under shared/, which stays feature-agnostic. */
export function AppLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 sm:px-6">
        <span className="text-lg font-semibold text-primary">{t('app.name')}</span>
        {user && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-text-muted">{user.email}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text hover:bg-background"
            >
              {t('auth.logout')}
            </button>
          </div>
        )}
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
