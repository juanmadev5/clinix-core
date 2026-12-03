import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { BrandLockup, Drawer, Toaster } from '../shared/ui'
import { FOCUS_RING_CLASS_NAME } from '../shared/ui/interactionStyles'
import { NavigationList } from './NavigationList'
import { ROUTE_PATHS } from './routePaths'
import { TopBar } from './TopBar'

const MAIN_CONTENT_ID = 'main-content'

/**
 * The authenticated-area shell: a fixed sidebar from `lg` up, a menu button opening the same
 * navigation as a drawer below that, the top bar, and the current route's content. Composes the
 * auth feature's hook, so it belongs here (the app's composition root) rather than under shared/,
 * which stays feature-agnostic. On every route change focus moves to `<main>`, so keyboard and
 * screen-reader users land at the start of the new screen instead of back on the link they used.
 */
export function AppLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [isNavigationDrawerOpen, setIsNavigationDrawerOpen] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const previousPathnameRef = useRef(pathname)

  useEffect(() => {
    if (previousPathnameRef.current === pathname) {
      return
    }
    previousPathnameRef.current = pathname
    mainRef.current?.focus()
  }, [pathname])

  if (!user) {
    return null
  }

  const closeNavigationDrawer = () => setIsNavigationDrawerOpen(false)

  return (
    <div className="min-h-svh bg-background">
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className="sr-only rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        {t('navigation.skipToContent')}
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
          <Link to={ROUTE_PATHS.home} className={`rounded-md ${FOCUS_RING_CLASS_NAME}`}>
            <BrandLockup />
          </Link>
        </div>
        <nav aria-label={t('navigation.primaryLabel')} className="flex-1 overflow-y-auto px-3 py-5">
          <NavigationList role={user.role} />
        </nav>
      </aside>

      <Drawer
        isOpen={isNavigationDrawerOpen}
        onClose={closeNavigationDrawer}
        title={t('navigation.drawerTitle')}
        side="left"
        size="sm"
      >
        <nav aria-label={t('navigation.primaryLabel')}>
          <NavigationList role={user.role} onNavigate={closeNavigationDrawer} />
        </nav>
      </Drawer>

      <div className="flex min-h-svh flex-col lg:pl-64">
        <TopBar
          user={user}
          isNavigationOpen={isNavigationDrawerOpen}
          onOpenNavigation={() => setIsNavigationDrawerOpen(true)}
          onLogout={logout}
        />
        <main
          id={MAIN_CONTENT_ID}
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          <Outlet />
        </main>
      </div>

      <Toaster />
    </div>
  )
}
