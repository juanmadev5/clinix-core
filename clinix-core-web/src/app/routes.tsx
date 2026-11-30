import { createBrowserRouter } from 'react-router-dom'
import { LoginPage } from '../features/auth/components/LoginPage'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { RedirectIfAuthenticatedRoute } from '../features/auth/components/RedirectIfAuthenticatedRoute'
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
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
