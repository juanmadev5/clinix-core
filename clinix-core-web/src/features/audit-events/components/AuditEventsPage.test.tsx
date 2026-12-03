import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuditEventsPage } from './AuditEventsPage'

const { listAuditEventsMock } = vi.hoisted(() => ({ listAuditEventsMock: vi.fn() }))

vi.mock('../services', () => ({
  auditEventsService: { listAuditEvents: listAuditEventsMock },
}))
vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'fake-token' }),
}))

const KNOWN_EVENT = {
  id: 'event-1',
  action: 'user.created',
  actorId: 'admin-1',
  actorEmail: 'admin@clinixcore.test',
  actorRole: 'Admin' as const,
  targetId: '22222222-2222-2222-2222-222222222222',
  targetType: 'user',
  occurredAt: '2026-12-01T10:00:00Z',
}
const UNKNOWN_EVENT = {
  id: 'event-2',
  action: 'future_feature.did_something',
  actorId: null,
  actorEmail: null,
  actorRole: null,
  targetId: null,
  targetType: null,
  occurredAt: '2026-12-01T09:00:00Z',
}

describe('AuditEventsPage', () => {
  beforeEach(() => {
    listAuditEventsMock.mockReset()
    listAuditEventsMock.mockResolvedValue({
      items: [KNOWN_EVENT, UNKNOWN_EVENT],
      page: 1,
      pageSize: 25,
      totalCount: 2,
      totalPages: 1,
    })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe('given events with a known and an unknown action code', () => {
    it('then the known one reads as a label and the unknown one still shows as its raw code', async () => {
      // When
      render(<AuditEventsPage />)

      // Then
      expect(await screen.findByText('Cuenta creada')).toBeInTheDocument()
      expect(screen.getByText('future_feature.did_something')).toBeInTheDocument()
      expect(screen.getByText(/cuenta desconocida/i)).toBeInTheDocument()
    })
  })

  describe('given a category is picked', () => {
    it('then it queries by that family prefix, trailing dot included', async () => {
      // Given
      render(<AuditEventsPage />)
      const user = userEvent.setup()
      await screen.findByText('Cuenta creada')

      // When
      await user.selectOptions(screen.getByLabelText(/tipo de acción/i), 'patient')

      // Then
      await waitFor(() =>
        expect(listAuditEventsMock).toHaveBeenLastCalledWith(
          expect.objectContaining({ actionPrefix: 'patient.' }),
          1,
          25,
          'fake-token',
        ),
      )
    })
  })

  describe("given an actor's email is clicked", () => {
    it('then it narrows the trail to that account and offers to remove the filter', async () => {
      // Given
      render(<AuditEventsPage />)
      const user = userEvent.setup()

      // When
      await user.click(await screen.findByRole('button', { name: 'admin@clinixcore.test' }))

      // Then
      await waitFor(() =>
        expect(listAuditEventsMock).toHaveBeenLastCalledWith(
          expect.objectContaining({ actorId: 'admin-1' }),
          1,
          25,
          'fake-token',
        ),
      )
      expect(screen.getByRole('button', { name: /quitar filtro/i })).toBeInTheDocument()
    })
  })

  describe('given no Grafana URL is configured', () => {
    it('then it offers no observability links', async () => {
      // Given
      vi.stubEnv('VITE_GRAFANA_URL', '')

      // When
      render(<AuditEventsPage />)
      await screen.findByText('Cuenta creada')

      // Then
      expect(screen.queryByRole('link', { name: /grafana/i })).not.toBeInTheDocument()
    })
  })

  describe('given a Grafana URL is configured', () => {
    it('then it links to its dashboards and Explore, opening in a new tab', async () => {
      // Given
      vi.stubEnv('VITE_GRAFANA_URL', 'http://localhost:3000/')

      // When
      render(<AuditEventsPage />)
      await screen.findByText('Cuenta creada')

      // Then
      const dashboardsLink = screen.getByRole('link', { name: /tableros/i })
      expect(dashboardsLink).toHaveAttribute('href', 'http://localhost:3000/dashboards')
      expect(dashboardsLink).toHaveAttribute('target', '_blank')
      expect(screen.getByRole('link', { name: /explorar/i })).toHaveAttribute('href', 'http://localhost:3000/explore')
    })
  })
})
