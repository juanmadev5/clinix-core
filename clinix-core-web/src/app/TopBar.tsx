import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import type { AuthenticatedUser } from '../features/auth/types/auth.types'
import { LanguageSwitcher } from '../shared/i18n/LanguageSwitcher'
import { ThemeToggle } from '../shared/theme/ThemeToggle'
import { BrandLockup, IconButton } from '../shared/ui'
import { FOCUS_RING_CLASS_NAME } from '../shared/ui/interactionStyles'
import { findNavItemForPath } from './navigation'
import { ROUTE_PATHS } from './routePaths'
import { UserMenu } from './UserMenu'

interface TopBarProps {
  user: AuthenticatedUser
  isNavigationOpen: boolean
  onOpenNavigation: () => void
  onLogout: () => void
}

/** The sticky bar above every screen: on small screens the menu button and the brand, on large
 * ones the current area as context (the sidebar carries the brand there); always the theme,
 * language and account controls. */
export function TopBar({ user, isNavigationOpen, onOpenNavigation, onLogout }: TopBarProps) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const currentNavItem = findNavItemForPath(pathname)

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-surface/95 px-4 backdrop-blur sm:gap-3 sm:px-6 lg:px-8">
      <IconButton
        icon={Menu}
        label={t('navigation.openMenu')}
        aria-expanded={isNavigationOpen}
        onClick={onOpenNavigation}
        className="lg:hidden"
      />
      <Link to={ROUTE_PATHS.home} className={`rounded-md lg:hidden ${FOCUS_RING_CLASS_NAME}`}>
        <BrandLockup isWordmarkResponsive />
      </Link>
      {currentNavItem && (
        <p className="hidden min-w-0 truncate text-sm text-text-muted lg:block">
          <span>{t(`navigation.groups.${currentNavItem.group}`)}</span>
          <span aria-hidden="true" className="px-2">
            /
          </span>
          <span className="font-medium text-text">{t(currentNavItem.labelKey)}</span>
        </p>
      )}
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
        <UserMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  )
}
