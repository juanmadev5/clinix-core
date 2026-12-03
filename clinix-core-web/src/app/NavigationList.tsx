import { useId } from 'react'
import { House } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import type { Role } from '../features/auth/types/auth.types'
import { joinClassNames } from '../shared/ui'
import { FOCUS_RING_CLASS_NAME } from '../shared/ui/interactionStyles'
import { getVisibleNavGroups } from './navigation'
import { ROUTE_PATHS } from './routePaths'

const ACTIVE_LINK_CLASS_NAME = 'bg-primary-subtle font-semibold text-primary'
const INACTIVE_LINK_CLASS_NAME = 'font-medium text-text-muted hover:bg-surface-muted hover:text-text'

function getNavLinkClassName({ isActive }: { isActive: boolean }): string {
  let stateClassName = INACTIVE_LINK_CLASS_NAME
  if (isActive) {
    stateClassName = ACTIVE_LINK_CLASS_NAME
  }
  return joinClassNames('flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors', stateClassName, FOCUS_RING_CLASS_NAME)
}

interface NavigationLinkProps {
  to: string
  label: string
  icon: LucideIcon
  isExactMatch?: boolean
  onNavigate?: () => void
}

function NavigationLink({ to, label, icon: Icon, isExactMatch = false, onNavigate }: NavigationLinkProps) {
  return (
    <NavLink to={to} end={isExactMatch} onClick={onNavigate} className={getNavLinkClassName}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
    </NavLink>
  )
}

interface NavigationListProps {
  role: Role
  /** Called after any link is followed - the mobile drawer uses it to close itself. */
  onNavigate?: () => void
}

/** The role-filtered menu shared by the desktop sidebar and the mobile drawer. */
export function NavigationList({ role, onNavigate }: NavigationListProps) {
  const { t } = useTranslation()
  const navGroups = getVisibleNavGroups(role)
  // The sidebar and the mobile drawer can both be in the DOM at once, so group-label ids must be unique per instance.
  const groupLabelIdPrefix = useId()

  return (
    <div className="flex flex-col gap-6">
      <ul>
        <li>
          <NavigationLink to={ROUTE_PATHS.home} label={t('navigation.home')} icon={House} isExactMatch onNavigate={onNavigate} />
        </li>
      </ul>
      {navGroups.map((navGroup) => (
        <div key={navGroup.id} className="flex flex-col gap-2">
          <p id={`${groupLabelIdPrefix}-${navGroup.id}`} className="px-3 text-xs font-semibold tracking-wide text-text-muted uppercase">
            {t(navGroup.labelKey)}
          </p>
          <ul aria-labelledby={`${groupLabelIdPrefix}-${navGroup.id}`} className="flex flex-col gap-0.5">
            {navGroup.items.map((navItem) => (
              <li key={navItem.id}>
                <NavigationLink to={navItem.path} label={t(navItem.labelKey)} icon={navItem.icon} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
