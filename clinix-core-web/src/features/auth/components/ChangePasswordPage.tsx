import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { Button, InlineAlert, useShowToast } from '../../../shared/ui'
import { useAuth } from '../hooks/useAuth'
import { AuthPageLayout } from './AuthPageLayout'
import { ChangePasswordForm } from './ChangePasswordForm'

/**
 * The forced change-password screen a freshly created or reset account is confined to (see
 * `RequirePasswordChangeRoute`/`ProtectedRoute`) until it replaces its temporary password - shell-
 * less like the sign-in screen, with signing out as the only other way out.
 */
export function ChangePasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const showToast = useShowToast()
  const { user, logout } = useAuth()

  const handleChanged = () => {
    showToast(t('auth.changePassword.success'))
    navigate(ROUTE_PATHS.home, { replace: true })
  }

  return (
    <AuthPageLayout title={t('auth.changePassword.forced.title')} subtitle={t('auth.changePassword.forced.subtitle')}>
      <div className="flex flex-col gap-6">
        {user && (
          <InlineAlert tone="info">{t('auth.changePassword.forced.notice', { email: user.email })}</InlineAlert>
        )}
        <ChangePasswordForm onChanged={handleChanged} />
        <div className="flex justify-center border-t border-border pt-4">
          <Button variant="ghost" size="sm" icon={LogOut} onClick={() => void logout()}>
            {t('auth.changePassword.forced.logoutInstead')}
          </Button>
        </div>
      </div>
    </AuthPageLayout>
  )
}
