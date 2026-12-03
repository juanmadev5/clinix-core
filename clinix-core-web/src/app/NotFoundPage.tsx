import { House, SearchX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BrandLockup, getButtonClassName } from '../shared/ui'
import { ROUTE_PATHS } from './routePaths'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <div className="px-4 py-5 sm:px-8">
        <BrandLockup />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="flex max-w-md flex-col items-center gap-5 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <SearchX aria-hidden="true" className="size-7" />
          </span>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold tracking-wide text-primary">{t('notFound.code')}</p>
            <h1 className="text-2xl font-semibold tracking-tight text-text">{t('notFound.title')}</h1>
            <p className="text-text-muted">{t('notFound.message')}</p>
          </div>
          <Link to={ROUTE_PATHS.home} className={getButtonClassName({ variant: 'primary', size: 'md' })}>
            <House aria-hidden="true" className="size-4" />
            {t('notFound.backHome')}
          </Link>
        </div>
      </main>
    </div>
  )
}
