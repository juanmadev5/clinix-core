import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router-dom'
import { APPOINTMENT_ACCESS_ROLES } from '../features/appointments/appointmentAccessRules'
import { useAuth } from '../features/auth/hooks/useAuth'
import { MEDIC_CONFIGURATION_ROLES } from '../features/medic-configuration/medicAccessRules'
import { PATIENT_ACCESS_ROLES } from '../features/patients/patientAccessRules'
import { SPECIALTY_VIEW_ROLES } from '../features/specialties/specialtyAccessRules'
import { USER_ACCOUNT_MANAGEMENT_ROLES } from '../features/users/userRoleHierarchy'
import { ThemeToggle } from '../shared/theme/ThemeToggle'
import { ROUTE_PATHS } from './routePaths'

/** Top-level authenticated-area shell: a header with a nav bar, and the current route's content
 * below it. Composes the auth feature's hook, so it belongs here (the app's composition root)
 * rather than under shared/, which stays feature-agnostic. */
export function AppLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const canManageUsers = user !== null && USER_ACCOUNT_MANAGEMENT_ROLES.includes(user.role)
  const canViewSpecialties = user !== null && SPECIALTY_VIEW_ROLES.includes(user.role)
  const canConfigureMedics = user !== null && MEDIC_CONFIGURATION_ROLES.includes(user.role)
  const canAccessPatients = user !== null && PATIENT_ACCESS_ROLES.includes(user.role)
  const canAccessAppointments = user !== null && APPOINTMENT_ACCESS_ROLES.includes(user.role)

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <span className="text-lg font-semibold text-primary">{t('app.name')}</span>
          {(canManageUsers || canViewSpecialties || canConfigureMedics || canAccessPatients || canAccessAppointments) && (
            <nav className="flex items-center gap-6">
              {canManageUsers && (
                <Link to={ROUTE_PATHS.users} className="text-sm font-medium text-text hover:text-primary">
                  {t('users.navLabel')}
                </Link>
              )}
              {canViewSpecialties && (
                <Link to={ROUTE_PATHS.specialties} className="text-sm font-medium text-text hover:text-primary">
                  {t('specialties.navLabel')}
                </Link>
              )}
              {canConfigureMedics && (
                <Link
                  to={ROUTE_PATHS.medicConfiguration}
                  className="text-sm font-medium text-text hover:text-primary"
                >
                  {t('medicConfiguration.navLabel')}
                </Link>
              )}
              {canAccessPatients && (
                <Link to={ROUTE_PATHS.patients} className="text-sm font-medium text-text hover:text-primary">
                  {t('patients.navLabel')}
                </Link>
              )}
              {canAccessAppointments && (
                <Link to={ROUTE_PATHS.appointments} className="text-sm font-medium text-text hover:text-primary">
                  {t('appointments.navLabel')}
                </Link>
              )}
            </nav>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ThemeToggle />
          {user && (
            <>
              <span className="text-sm text-text-muted">{user.email}</span>
              <button
                type="button"
                onClick={logout}
                className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text hover:bg-background"
              >
                {t('auth.logout')}
              </button>
            </>
          )}
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
