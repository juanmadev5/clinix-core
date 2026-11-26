import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from './routePaths'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-background px-4 text-center">
      <h1 className="text-2xl font-semibold text-text">{t('notFound.title')}</h1>
      <p className="text-text-muted">{t('notFound.message')}</p>
      <Link to={ROUTE_PATHS.home} className="text-primary underline">
        {t('notFound.backHome')}
      </Link>
    </div>
  )
}
