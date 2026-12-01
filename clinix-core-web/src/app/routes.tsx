import { createBrowserRouter } from 'react-router-dom'
import { AppointmentsPage } from '../features/appointments/components/AppointmentsPage'
import { APPOINTMENT_ACCESS_ROLES } from '../features/appointments/appointmentAccessRules'
import { LoginPage } from '../features/auth/components/LoginPage'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { RedirectIfAuthenticatedRoute } from '../features/auth/components/RedirectIfAuthenticatedRoute'
import { MedicConfigurationPage } from '../features/medic-configuration/components/MedicConfigurationPage'
import { MEDIC_CONFIGURATION_ROLES } from '../features/medic-configuration/medicAccessRules'
import { PatientsPage } from '../features/patients/components/PatientsPage'
import { PATIENT_ACCESS_ROLES } from '../features/patients/patientAccessRules'
import { SpecialtiesPage } from '../features/specialties/components/SpecialtiesPage'
import { SPECIALTY_VIEW_ROLES } from '../features/specialties/specialtyAccessRules'
import { UsersPage } from '../features/users/components/UsersPage'
import { USER_ACCOUNT_MANAGEMENT_ROLES } from '../features/users/userRoleHierarchy'
import { AppLayout } from './AppLayout'
import { HomePage } from './HomePage'
import { NotFoundPage } from './NotFoundPage'
import { ROUTE_PATHS } from './routePaths'

export const router = createBrowserRouter([
  {
    path: ROUTE_PATHS.login,
    element: (
      <RedirectIfAuthenticatedRoute>
        <LoginPage />
      </RedirectIfAuthenticatedRoute>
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
      {
        path: ROUTE_PATHS.users.slice(1),
        element: (
          <ProtectedRoute allowedRoles={USER_ACCOUNT_MANAGEMENT_ROLES}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTE_PATHS.specialties.slice(1),
        element: (
          <ProtectedRoute allowedRoles={SPECIALTY_VIEW_ROLES}>
            <SpecialtiesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTE_PATHS.medicConfiguration.slice(1),
        element: (
          <ProtectedRoute allowedRoles={MEDIC_CONFIGURATION_ROLES}>
            <MedicConfigurationPage />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTE_PATHS.patients.slice(1),
        element: (
          <ProtectedRoute allowedRoles={PATIENT_ACCESS_ROLES}>
            <PatientsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTE_PATHS.appointments.slice(1),
        element: (
          <ProtectedRoute allowedRoles={APPOINTMENT_ACCESS_ROLES}>
            <AppointmentsPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
