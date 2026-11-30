import { useTranslation } from 'react-i18next'
import { LoginForm } from './LoginForm'

export function LoginPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-8">
        <h1 className="mb-1 text-center text-2xl font-semibold text-text">
          {t('auth.login.title')}
        </h1>
        <p className="mb-6 text-center text-sm text-text-muted">{t('auth.login.subtitle')}</p>
        <LoginForm />
      </div>
    </div>
  )
}
