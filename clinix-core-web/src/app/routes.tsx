import { createBrowserRouter } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import type { ReactNode } from 'react'
import { ChangePasswordPage } from '../features/auth/components/ChangePasswordPage'
import { LoginPage } from '../features/auth/components/LoginPage'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { RedirectIfAuthenticatedRoute } from '../features/auth/components/RedirectIfAuthenticatedRoute'
import { RequirePasswordChangeRoute } from '../features/auth/components/RequirePasswordChangeRoute'
import { CLINICAL_RECORD_ACCESS_ROLES } from '../features/clinical-records/clinicalRecordAccessRules'
import { CORRIDOR_MANAGEMENT_ROLES } from '../features/corridors/corridorAccessRules'
import { QUEUE_VISIBILITY_ROLES } from '../features/queue/queueAccessRules'
import {
  AppLayout,
  AppointmentsPage,
  AuditEventsPage,
  ClinicalRecordPage,
  CorridorBoardPage,
  CorridorDetailPage,
  CorridorsPage,
  MedicConfigurationPage,
  MedicQueuePage,
  PatientAccessPage,
  PatientsPage,
  SpecialtiesPage,
  UsersPage,
} from './LazyPages'
import { HomePage } from './HomePage'
import { getNavItem } from './navigation'
import type { NavItemId } from './navigation'
import { NotFoundPage } from './NotFoundPage'
import { ROUTE_PATHS } from './routePaths'

/** A child route for a top-level screen, taking its path and its allowed roles from the same
 * navigation entry the menu shows - so the guard and the menu can't drift apart. */
function navigationRoute(navItemId: NavItemId, page: ReactNode): RouteObject {
  const navItem = getNavItem(navItemId)
  return {
    path: navItem.path.slice(1),
    element: <ProtectedRoute allowedRoles={navItem.allowedRoles}>{page}</ProtectedRoute>,
  }
}

/** The app's full route table - exported on its own (separately from `router`) so a test can mount
 * the real route/guard configuration in a memory router instead of a re-declared copy of it. */
export const appRoutes: RouteObject[] = [
  {
    path: ROUTE_PATHS.login,
    element: (
      <RedirectIfAuthenticatedRoute>
        <LoginPage />
      </RedirectIfAuthenticatedRoute>
    ),
  },
  {
    // Outside the app shell on purpose: while a forced change is pending, nothing else is reachable.
    path: ROUTE_PATHS.changePassword,
    element: (
      <RequirePasswordChangeRoute>
        <ChangePasswordPage />
      </RequirePasswordChangeRoute>
    ),
  },
  {
    path: ROUTE_PATHS.home,
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <HomePage /> },
      navigationRoute('users', <UsersPage />),
      navigationRoute('specialties', <SpecialtiesPage />),
      navigationRoute('medicConfiguration', <MedicConfigurationPage />),
      navigationRoute('patients', <PatientsPage />),
      navigationRoute('appointments', <AppointmentsPage />),
      navigationRoute('medicQueue', <MedicQueuePage />),
      navigationRoute('corridors', <CorridorsPage />),
      navigationRoute('patientAccess', <PatientAccessPage />),
      navigationRoute('auditEvents', <AuditEventsPage />),
      {
        path: ROUTE_PATHS.corridorDetail.slice(1),
        element: (
          <ProtectedRoute allowedRoles={CORRIDOR_MANAGEMENT_ROLES}>
            <CorridorDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTE_PATHS.patientClinicalRecord.slice(1),
        element: (
          <ProtectedRoute allowedRoles={CLINICAL_RECORD_ACCESS_ROLES}>
            <ClinicalRecordPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    // Outside the app shell on purpose: the waiting-room board takes the whole screen of a TV.
    path: ROUTE_PATHS.corridorBoard,
    element: (
      <ProtectedRoute allowedRoles={QUEUE_VISIBILITY_ROLES}>
        <CorridorBoardPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]

export const router = createBrowserRouter(appRoutes)
