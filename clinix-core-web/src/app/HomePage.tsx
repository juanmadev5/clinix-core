import { ArrowRight, Hourglass } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { getRoleLabel } from '../features/users/roleLabels'
import { EmptyState, joinClassNames, PageContainer, PageHeader, Panel } from '../shared/ui'
import { FOCUS_RING_CLASS_NAME } from '../shared/ui/interactionStyles'
import { getVisibleNavItems } from './navigation'

/** The authenticated landing page: who's signed in and as what, plus a shortcut tile for every
 * screen that role can open - driven by the same navigation config as the menu, so the two can
 * never disagree. A role with no screens yet gets an explicit "your area is coming" state. */
export function HomePage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  if (!user) {
    return null
  }

  const quickAccessItems = getVisibleNavItems(user.role)

  return (
    <PageContainer>
      <PageHeader
        eyebrow={getRoleLabel(t, user.role)}
        title={t('home.greeting')}
        description={t('home.signedInAs', { email: user.email })}
      />

      {quickAccessItems.length === 0 && (
        <Panel>
          <EmptyState icon={Hourglass} title={t('home.noScreens.title')} description={t('home.noScreens.description')} />
        </Panel>
      )}

      {quickAccessItems.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-text-muted">{t('home.quickAccessTitle')}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {quickAccessItems.map((navItem) => {
              const Icon = navItem.icon
              return (
                <li key={navItem.id}>
                  <Link
                    to={navItem.path}
                    className={joinClassNames(
                      'group flex h-full items-start gap-4 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary hover:bg-surface-muted',
                      FOCUS_RING_CLASS_NAME,
                    )}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-text">
                        {t(navItem.labelKey)}
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        />
                      </span>
                      <span className="text-sm text-text-muted">{t(navItem.descriptionKey)}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </PageContainer>
  )
}
