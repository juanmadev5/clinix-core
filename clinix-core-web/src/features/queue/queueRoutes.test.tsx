import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { appRoutes } from '../../app/routes'
import { useAuthStore } from '../auth/hooks/authStore'
import type { Role } from '../auth/types/auth.types'

// `AppLayout`'s theme toggle reads `window.matchMedia` at import time, which jsdom doesn't
// implement - irrelevant to the route guards this suite exercises.
vi.mock('../../shared/theme/ThemeToggle', () => ({ ThemeToggle: () => null }))
vi.mock('./components/CorridorBoardPage', () => ({ CorridorBoardPage: () => <div>corridor-board-page</div> }))
vi.mock('./components/MedicQueuePage', () => ({ MedicQueuePage: () => <div>medic-queue-page</div> }))
vi.mock('../corridors/components/CorridorDetailPage', () => ({
  CorridorDetailPage: () => <div>corridor-detail-page</div>,
}))

const CORRIDOR_ID = '11111111-1111-1111-1111-111111111111'

function renderAs(role: Role, path: string) {
  useAuthStore.getState().setSession({
    user: { id: 'user-1', email: 'user@clinixcore.test', role },
    accessToken: 'fake-token',
    mustChangePassword: false,
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  return render(<RouterProvider router={router} />)
}

describe('appRoutes - waiting-room routes', () => {
  afterEach(() => {
    useAuthStore.getState().clearSession()
  })

  describe('given the corridor board URL', () => {
    it.each<Role>(['Display', 'Medic', 'Special', 'Reception'])('then %s may open it', async (role) => {
      // When
      renderAs(role, `/corridors/${CORRIDOR_ID}/board`)

      // Then
      expect(await screen.findByText('corridor-board-page')).toBeInTheDocument()
    })

    it.each<Role>(['SysAdmin', 'Admin'])('then %s is blocked, since they never see patient names', async (role) => {
      // When
      renderAs(role, `/corridors/${CORRIDOR_ID}/board`)

      // Then
      expect(await screen.findByRole('alert')).toHaveTextContent(/no tenés permiso/i)
      expect(screen.queryByText('corridor-board-page')).not.toBeInTheDocument()
    })
  })

  describe('given a corridor set-up URL', () => {
    it.each<Role>(['Medic', 'Reception', 'Admin'])('then %s is blocked, since only display manages corridors', async (role) => {
      // When
      renderAs(role, `/corridors/${CORRIDOR_ID}`)

      // Then
      expect(await screen.findByRole('alert')).toHaveTextContent(/no tenés permiso/i)
      expect(screen.queryByText('corridor-detail-page')).not.toBeInTheDocument()
    })
  })

  describe("given the médico's own queue URL", () => {
    it('then a médico may open it and a special may not', async () => {
      // When
      const { unmount } = renderAs('Medic', '/my-queue')

      // Then
      expect(await screen.findByText('medic-queue-page')).toBeInTheDocument()

      // When
      unmount()
      renderAs('Special', '/my-queue')

      // Then
      expect(await screen.findByRole('alert')).toHaveTextContent(/no tenés permiso/i)
    })
  })
})
