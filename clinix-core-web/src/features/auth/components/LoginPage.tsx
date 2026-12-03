import { useTranslation } from 'react-i18next'
import { AuthPageLayout } from './AuthPageLayout'
import { LoginForm } from './LoginForm'

/** Sign-in screen. */
export function LoginPage() {
  const { t } = useTranslation()

  return (
    <AuthPageLayout title={t('auth.login.title')} subtitle={t('auth.login.subtitle')}>
      <LoginForm />
    </AuthPageLayout>
  )
}
