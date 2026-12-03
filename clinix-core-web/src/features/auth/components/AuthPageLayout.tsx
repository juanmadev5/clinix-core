import type { ReactNode } from 'react'
import { CalendarDays, FileHeart, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../../../shared/i18n/LanguageSwitcher'
import { ThemeToggle } from '../../../shared/theme/ThemeToggle'
import { BrandLockup } from '../../../shared/ui'

interface BrandHighlight {
  icon: LucideIcon
  labelKey: string
}

const BRAND_HIGHLIGHTS: readonly BrandHighlight[] = [
  { icon: Users, labelKey: 'auth.login.brand.highlights.patients' },
  { icon: CalendarDays, labelKey: 'auth.login.brand.highlights.appointments' },
  { icon: FileHeart, labelKey: 'auth.login.brand.highlights.records' },
]

interface AuthPageLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

/** The shell-less frame of the sign-in and forced change-password screens: a brand panel beside
 * the content from `lg` up, just the content (with a compact brand header) below that. Theme and
 * language can be set from here too, before the app shell is reachable. */
export function AuthPageLayout({ title, subtitle, children }: AuthPageLayoutProps) {
  const { t } = useTranslation()

  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-primary p-12 text-on-accent lg:flex">
        <BrandLockup tone="inverted" />
        <div className="flex max-w-md flex-col gap-8">
          <p className="text-3xl leading-tight font-semibold tracking-tight">{t('auth.login.brand.tagline')}</p>
          <ul className="flex flex-col gap-4">
            {BRAND_HIGHLIGHTS.map((highlight) => {
              const Icon = highlight.icon
              return (
                <li key={highlight.labelKey} className="flex items-center gap-3 text-base">
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  {t(highlight.labelKey)}
                </li>
              )
            })}
          </ul>
        </div>
        <p className="text-sm">{t('auth.login.brand.footer')}</p>
      </aside>

      <main className="flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <span className="lg:invisible">
            <BrandLockup />
          </span>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <h1 className="text-2xl font-semibold tracking-tight text-text">{title}</h1>
            <p className="mt-1 text-sm text-text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </main>
    </div>
  )
}
