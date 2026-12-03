import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '../features/auth/hooks/authStore'
import type { Role } from '../features/auth/types/auth.types'
import { appRoutes } from './routes'

// `AppLayout`'s theme toggle reads `window.matchMedia` at import time, which jsdom doesn't
// implement - irrelevant to the route guard this suite exercises.
vi.mock('../shared/theme/ThemeToggle', () => ({
  ThemeToggle: () => null,
}))

vi.mock('../features/clinical-records/components/ClinicalRecordPage', () => ({
  ClinicalRecordPage: () => <div>clinical-record-page</div>,
}))

vi.mock('../features/auth/components/ChangePasswordPage', () => ({
  ChangePasswordPage: () => <div>change-password-page</div>,
}))

const VALID_PATIENT_ID = '11111111-1111-1111-1111-111111111111'

function renderAtClinicalRecordRouteAs(role: Role) {
  useAuthStore.getState().setSession({
    user: { id: 'user-1', email: 'user@clinixcore.test', role },
    accessToken: 'fake-token',
    mustChangePassword: false,
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: [`/patients/${VALID_PATIENT_ID}`] })
  return render(<RouterProvider router={router} />)
}

describe('appRoutes - patient clinical record route', () => {
  afterEach(() => {
    useAuthStore.getState().clearSession()
  })

  describe('given a signed-in user whose role never sees clinical data', () => {
    describe('when they navigate to a patient clinical record URL', () => {
      it.each<Role>(['SysAdmin', 'Admin', 'Reception', 'Display'])(
        'then ProtectedRoute blocks %s with the not-authorized message and never mounts the page',
        async (role) => {
          // When
          renderAtClinicalRecordRouteAs(role)

          // Then
          expect(await screen.findByRole('alert')).toHaveTextContent(/no tenés permiso/i)
          expect(screen.queryByText('clinical-record-page')).not.toBeInTheDocument()
        },
      )
    })
  })

  describe('given a signed-in user whose role may read clinical data', () => {
    describe('when they navigate to the same URL', () => {
      it.each<Role>(['Medic', 'Special'])('then ProtectedRoute lets %s mount the clinical record page', async (role) => {
        // When
        renderAtClinicalRecordRouteAs(role)

        // Then
        expect(await screen.findByText('clinical-record-page')).toBeInTheDocument()
      })
    })
  })
})

describe('appRoutes - forced password change', () => {
  afterEach(() => {
    useAuthStore.getState().clearSession()
  })

  function renderAt(path: string, mustChangePassword: boolean) {
    useAuthStore.getState().setSession({
      user: { id: 'user-1', email: 'user@clinixcore.test', role: 'Medic' },
      accessToken: 'fake-token',
      mustChangePassword,
    })
    const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
    render(<RouterProvider router={router} />)
    return router
  }

  describe('given a session that must change its password', () => {
    it.each(['/', `/patients/${VALID_PATIENT_ID}`, '/appointments'])(
      'then opening %s lands on the change-password screen instead',
      async (path) => {
        // When
        const router = renderAt(path, true)

        // Then
        expect(await screen.findByText('change-password-page')).toBeInTheDocument()
        expect(router.state.location.pathname).toBe('/change-password')
      },
    )
  })

  describe('given a session with nothing pending', () => {
    it('then the change-password screen sends it home', async () => {
      // When
      const router = renderAt('/change-password', false)

      // Then
      await screen.findByRole('heading', { level: 1 })
      expect(router.state.location.pathname).toBe('/')
      expect(screen.queryByText('change-password-page')).not.toBeInTheDocument()
    })
  })
})
